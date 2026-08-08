from __future__ import annotations

import io
import os
import time
import wave
from argparse import Namespace
from pathlib import Path
from types import SimpleNamespace

import pytest

import main


def wav_bytes(*, frames: int = 80, frame_rate: int = 8000) -> bytes:
    output = io.BytesIO()
    with wave.open(output, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(frame_rate)
        wav_file.writeframes(b"\x00\x00" * frames)
    return output.getvalue()


def enable_offline_uploads(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(main, "api_key_is_configured", lambda: True)
    monkeypatch.setattr(main.shutil, "which", lambda _name: None)


def test_runtime_config_is_strict_and_supports_max_reasoning() -> None:
    config = main.load_runtime_config(
        {
            "MAX_UPLOAD_MB": "1",
            "ANALYSIS_REASONING_EFFORT": "max",
            "ANALYSIS_REVIEW_ENABLED": "off",
            "WEB_PORT": "65535",
        }
    )

    assert config.max_upload_mb == 1
    assert config.analysis_reasoning_effort == "max"
    assert config.analysis_review_enabled is False
    assert config.web_port == 65535

    with pytest.raises(main.ConfigurationError, match="MAX_UPLOAD_MB"):
        main.load_runtime_config({"MAX_UPLOAD_MB": "not-a-number"})
    with pytest.raises(main.ConfigurationError, match="ANALYSIS_REVIEW_ENABLED"):
        main.load_runtime_config({"ANALYSIS_REVIEW_ENABLED": "sometimes"})
    with pytest.raises(main.ConfigurationError, match="ANALYSIS_REASONING_EFFORT"):
        main.load_runtime_config({"ANALYSIS_REASONING_EFFORT": "extreme"})


@pytest.mark.parametrize("host", ["127.0.0.1", "127.10.0.2", "::1", "localhost"])
def test_loopback_bindings_are_safe_by_default(host: str) -> None:
    trusted = main.validate_server_binding(
        host,
        trusted_hosts=("localhost", "127.0.0.1", "[::1]"),
    )
    assert trusted


@pytest.mark.parametrize("host", ["192.0.2.10", "0.0.0.0", "::"])
def test_non_loopback_binding_is_always_rejected(host: str) -> None:
    with pytest.raises(main.ConfigurationError, match="authentication"):
        main.validate_server_binding(
            host,
            trusted_hosts=("localhost",),
        )


@pytest.mark.parametrize(
    ("payload", "family", "mime_type"),
    [
        (b"RIFF\x00\x00\x00\x00WAVEfmt ", "wav", "audio/wav"),
        (b"ID3\x04\x00\x00\x00\x00\x00\x00", "mpeg_audio", "audio/mpeg"),
        (b"\xff\xfb\x90\x00", "mpeg_audio", "audio/mpeg"),
        (b"\x00\x00\x00\x18ftypM4A ", "iso_bmff", "audio/mp4"),
        (b"\x1aE\xdf\xa3webm", "webm", "audio/webm"),
        (b"\x00\x00\x01\xba\x00", "mpeg_program", "audio/mpeg"),
    ],
)
def test_lightweight_media_signature_detection(payload: bytes, family: str, mime_type: str) -> None:
    detected = main.detect_media_signature(payload)
    assert detected is not None
    assert detected.family == family
    assert detected.mime_type == mime_type


def test_wav_duration_limit_is_enforced_without_ffprobe(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(main.shutil, "which", lambda _name: None)
    audio = tmp_path / "meeting.wav"
    audio.write_bytes(wav_bytes(frames=8000, frame_rate=8000))

    mime_type, duration = main.validate_uploaded_media(audio, ".wav", max_duration_seconds=2)
    assert mime_type == "audio/wav"
    assert duration == pytest.approx(1.0)
    with pytest.raises(main.AppError) as error:
        main.validate_uploaded_media(audio, ".wav", max_duration_seconds=0)
    assert error.value.code == "AUDIO_TOO_LONG"


def test_compressed_media_requires_ffprobe_before_processing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(main.shutil, "which", lambda _name: None)
    audio = tmp_path / "meeting.mp3"
    audio.write_bytes(b"ID3\x04\x00\x00\x00\x00\x00\x00")

    with pytest.raises(main.AppError) as error:
        main.validate_uploaded_media(audio, ".mp3")

    assert error.value.code == "FFPROBE_REQUIRED"


def test_cli_rejects_unprobed_media_before_creating_client(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(main.shutil, "which", lambda _name: None)
    client_created = False

    def unexpected_client():
        nonlocal client_created
        client_created = True
        raise AssertionError("client must not be created")

    monkeypatch.setattr(main, "build_client", unexpected_client)
    audio = tmp_path / "meeting.mp3"
    audio.write_bytes(b"ID3\x04\x00\x00\x00\x00\x00\x00")

    assert main.run_cli(audio, tmp_path / "output") == 1
    assert client_created is False


def test_ffprobe_duration_is_parsed_without_external_execution(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    audio = tmp_path / "meeting.webm"
    audio.write_bytes(b"\x1aE\xdf\xa3webm")
    seen: dict[str, object] = {}

    def fake_run(command, **kwargs):
        seen["command"] = command
        seen.update(kwargs)
        return SimpleNamespace(
            returncode=0,
            stdout='{"streams":[{"duration":"12.5"}],"format":{"duration":"13"}}',
        )

    monkeypatch.setattr(main.subprocess, "run", fake_run)
    duration = main.probe_audio_duration(
        audio, main.DetectedMedia("webm", "audio/webm"), ffprobe_path="ffprobe"
    )
    assert duration == 13.0
    assert seen["command"][0] == "ffprobe"
    assert seen["shell"] is False
    assert seen["timeout"] == 10


def test_markdown_and_email_exports_are_inert_and_single_line() -> None:
    analysis = {
        "title": "Review\r\nBcc: attacker@example.test <script>alert(1)</script>",
        "one_line_summary": "[click](javascript:alert(1))\n# injected",
        "executive_summary": "<img src=x onerror=alert(1)>",
        "management_brief": ["![track](https://example.test/pixel)"],
        "risks": ["```\n<script>bad()</script>"],
        "open_questions": [],
    }

    email = main.build_follow_up_email(analysis)
    report = main.analysis_to_markdown(analysis)

    assert "\r" not in email["subject"] and "\n" not in email["subject"]
    assert "<script>" not in report
    assert "<img" not in report
    assert "](javascript:" not in report
    assert "\\[click\\]" in report
    assert "&lt;script&gt;" in report
    assert "\n# injected" not in report


def test_log_redaction_removes_credentials_job_ids_and_home_path() -> None:
    raw = (
        "OPENAI_API_KEY=sk-abcdefghijk Authorization: Bearer secret-token "
        "0123456789abcdef0123456789abcdef " + str(Path.home() / "private.wav")
    )
    redacted = main.redact_log_text(raw)
    assert "sk-abcdefghijk" not in redacted
    assert "secret-token" not in redacted
    assert "0123456789abcdef0123456789abcdef" not in redacted
    assert str(Path.home()) not in redacted


def test_stale_temp_cleanup_is_scoped_and_age_bounded(tmp_path: Path) -> None:
    root = tmp_path / "app-temp"
    root.mkdir()
    stale = root / "voice_upload_stale.wav"
    fresh = root / "voice_upload_fresh.wav"
    unrelated = root / "keep-me.txt"
    for path in (stale, fresh, unrelated):
        path.write_bytes(b"x")
    os.utime(stale, (10, 10))

    removed = main.cleanup_stale_temp_artifacts(root, older_than_seconds=50, now=100)

    assert removed == 1
    assert not stale.exists()
    assert fresh.exists()
    assert unrelated.exists()


def test_finished_job_ttl_and_count_pruning() -> None:
    with main.jobs_lock:
        main.jobs.update(
            {
                "old": {"status": "completed", "_finished_at": 1.0, "result": "secret"},
                "new": {"status": "failed", "_finished_at": 99.0},
                "active": {"status": "analyzing", "_finished_at": 0.0},
            }
        )

    main.cleanup_finished_jobs(now=100.0, ttl_seconds=50, max_finished_jobs=1)

    assert set(main.jobs) == {"new", "active"}


def test_origin_header_marker_and_fetch_site_policy(client, api_headers) -> None:
    missing_marker = client.post("/api/jobs", headers={"Origin": "http://localhost"})
    evil = client.post(
        "/api/jobs",
        headers={"X-AIONEX-Request": "1", "Origin": "https://evil.example"},
    )
    same_site = client.post(
        "/api/jobs",
        headers={
            "X-AIONEX-Request": "1",
            "Origin": "http://localhost",
            "Sec-Fetch-Site": "same-site",
        },
    )
    direct = client.post(
        "/api/jobs",
        headers={
            "X-AIONEX-Request": "1",
            "X-AIONEX-Idempotency-Key": "test-direct-request-0001",
        },
    )

    assert missing_marker.status_code == 403
    assert evil.status_code == 403
    assert same_site.status_code == 403
    assert direct.status_code == 503  # Provenance passed; the fixture has no real key.
    assert client.post("/api/jobs", headers=api_headers).status_code == 503


def test_missing_key_rejected_before_tempfile_or_submit(
    client, api_headers, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        main.tempfile,
        "NamedTemporaryFile",
        lambda *args, **kwargs: (_ for _ in ()).throw(
            AssertionError("upload persistence must not start")
        ),
    )
    response = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), "meeting.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    assert response.status_code == 503
    assert response.get_json()["error"]["code"] == "API_KEY_MISSING"


def test_live_submission_requires_idempotency_key(client, monkeypatch: pytest.MonkeyPatch) -> None:
    enable_offline_uploads(monkeypatch)
    response = client.post(
        "/api/jobs",
        headers={"X-AIONEX-Request": "1"},
    )
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "IDEMPOTENCY_KEY_REQUIRED"


def test_duplicate_idempotency_key_returns_existing_job_without_resubmission(
    client,
    api_headers,
    capture_executor,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    enable_offline_uploads(monkeypatch)
    first = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), "meeting.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    duplicate = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), "meeting.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )

    assert first.status_code == 202
    assert duplicate.status_code == 200
    assert duplicate.get_json() == {
        "ok": True,
        "job_id": first.get_json()["job_id"],
        "deduplicated": True,
    }
    assert len(capture_executor.calls) == 1
    capture_executor.futures[0].cancel()


def test_valid_upload_preserves_long_suffix_uses_canonical_mime_and_cleans_on_cancel(
    client,
    api_headers,
    capture_executor,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    enable_offline_uploads(monkeypatch)
    long_name = ("a" * 240) + ".WAV"

    response = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), long_name), "source": "upload"},
        content_type="multipart/form-data",
        headers=api_headers,
    )

    assert response.status_code == 202
    job_id = response.get_json()["job_id"]
    with main.jobs_lock:
        assert len(main.jobs[job_id]["filename"]) == 180
        assert str(main.jobs[job_id]["filename"]).endswith(".wav")
    args, kwargs = capture_executor.calls[0]
    upload_path = args[2]
    assert kwargs["mime_type"] == "audio/wav"
    assert upload_path.exists()
    assert main.app.config["JOB_ADMISSION"].active == 1

    assert capture_executor.futures[0].cancel()
    assert not upload_path.exists()
    assert main.app.config["JOB_ADMISSION"].active == 0
    with main.jobs_lock:
        assert main.jobs[job_id]["status"] == "failed"


def test_manual_file_limit_has_multipart_headroom(
    client,
    api_headers,
    capture_executor,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    enable_offline_uploads(monkeypatch)
    payload = wav_bytes()
    exact = payload + (b"\x00" * (1024 - len(payload)))
    main.app.config.update(MAX_FILE_BYTES=1024, MAX_CONTENT_LENGTH=1024 + 1024 * 1024)

    accepted = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(exact), "exact.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    assert accepted.status_code == 202
    capture_executor.futures[0].cancel()

    too_large = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(exact + b"x"), "large.wav")},
        content_type="multipart/form-data",
        headers={
            **api_headers,
            "X-AIONEX-Idempotency-Key": "test-idempotency-key-0002",
        },
    )
    assert too_large.status_code == 413


def test_queue_full_rejects_before_persistence(
    client, api_headers, monkeypatch: pytest.MonkeyPatch
) -> None:
    enable_offline_uploads(monkeypatch)
    admission = main.AdmissionController(1)
    assert admission.try_acquire()
    main.app.config["JOB_ADMISSION"] = admission

    response = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), "meeting.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    assert response.status_code == 429
    assert response.headers["Retry-After"] == "5"
    assert not Path(main.app.config["TEMP_ROOT"]).exists()
    admission.release()


def test_submit_failure_rolls_back_job_upload_and_admission(
    client, api_headers, monkeypatch: pytest.MonkeyPatch
) -> None:
    enable_offline_uploads(monkeypatch)

    class FailingExecutor:
        def submit(self, *args, **kwargs):
            raise RuntimeError("secret provider detail")

    main.app.config["JOB_EXECUTOR"] = FailingExecutor()
    response = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(wav_bytes()), "meeting.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )

    assert response.status_code == 500
    assert not main.jobs
    assert main.app.config["JOB_ADMISSION"].active == 0
    assert not list(Path(main.app.config["TEMP_ROOT"]).glob("voice_upload_*"))


def test_bad_magic_api_errors_and_expired_get_are_json(
    client, api_headers, monkeypatch: pytest.MonkeyPatch
) -> None:
    enable_offline_uploads(monkeypatch)
    invalid = client.post(
        "/api/jobs",
        data={"audio": (io.BytesIO(b"not really a wav"), "fake.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    assert invalid.status_code == 415
    assert invalid.get_json()["error"]["code"] == "INVALID_MEDIA_SIGNATURE"

    unknown_api = client.get("/api/does-not-exist")
    wrong_method = client.get("/api/jobs")
    assert unknown_api.status_code == 404 and unknown_api.is_json
    assert wrong_method.status_code == 405 and wrong_method.is_json

    job_id = "a" * 32
    now = time.monotonic()
    with main.jobs_lock:
        main.jobs[job_id] = {
            "id": job_id,
            "status": "completed",
            "result": {"transcript": "sensitive"},
            "_finished_at": now - 100,
        }
    main.app.config["JOB_TTL_SECONDS"] = 60
    expired = client.get(f"/api/jobs/{job_id}")
    assert expired.status_code == 404
    assert job_id not in main.jobs


def test_untrusted_host_is_rejected(client) -> None:
    response = client.get("/api/health", base_url="http://evil.example")
    assert response.status_code == 400


def test_cli_stats_match_web_result_shape(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    audio = tmp_path / "meeting.wav"
    audio.write_bytes(wav_bytes())
    analysis = {
        "decisions": [{}],
        "action_items": [{}, {}],
        "deadlines": [],
        "commitments": [{}],
        "follow_up_plan": [{}],
        "quote_highlights": [{}, {}, {}],
        "title": "Meeting",
        "open_questions": [],
    }

    class AnalysisResult:
        def model_dump(self, mode="json"):
            return analysis

    captured: dict[str, object] = {}
    monkeypatch.setattr(main, "build_client", lambda: object())
    monkeypatch.setattr(
        main,
        "transcribe_audio",
        lambda *args, **kwargs: (
            "hello world",
            [main.TranscriptSegment(0, 2, "hello world")],
        ),
    )
    monkeypatch.setattr(
        main, "analyze_transcript", lambda *args, **kwargs: (AnalysisResult(), False)
    )
    monkeypatch.setattr(
        main, "save_cli_outputs", lambda _path, result: captured.update(result=result)
    )

    assert main.run_cli(audio, tmp_path / "out") == 0
    result = captured["result"]
    stats = result["stats"]
    assert stats["decision_count"] == 1
    assert stats["action_count"] == 2
    assert stats["deadline_count"] == 0
    assert stats["commitment_count"] == 1
    assert stats["follow_up_count"] == 1
    assert stats["quote_count"] == 3
    assert isinstance(stats["processing_seconds"], float)


def test_main_never_enables_werkzeug_debugger(monkeypatch: pytest.MonkeyPatch) -> None:
    run_options: dict[str, object] = {}
    monkeypatch.setattr(
        main,
        "parse_args",
        lambda: Namespace(
            audio_file=None,
            output=Path("output"),
            host="127.0.0.1",
            port=5000,
            no_browser=True,
            debug=True,
        ),
    )
    monkeypatch.setattr(main, "ensure_temp_root", lambda *args, **kwargs: main.TEMP_ROOT)
    monkeypatch.setattr(main, "cleanup_stale_temp_artifacts", lambda *args, **kwargs: 0)
    monkeypatch.setattr(main.app, "run", lambda **kwargs: run_options.update(kwargs))

    assert main.main() == 0
    assert run_options["debug"] is False
    assert run_options["use_debugger"] is False
    assert run_options["use_reloader"] is False
