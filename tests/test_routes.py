from __future__ import annotations

from io import BytesIO

import main


def test_index_and_health_are_available_without_a_live_key(client) -> None:
    index = client.get("/")
    health = client.get("/api/health")

    assert index.status_code == 200
    assert b"Meeting Lens AI" in index.data
    assert health.status_code == 200
    assert health.get_json()["ready"] is False


def test_security_and_cache_headers(client) -> None:
    index = client.get("/")
    health = client.get("/api/health")

    assert index.headers["X-Content-Type-Options"] == "nosniff"
    assert index.headers["X-Frame-Options"] == "DENY"
    assert index.headers["Referrer-Policy"] == "no-referrer"
    assert "default-src 'self'" in index.headers["Content-Security-Policy"]
    assert health.headers["Cache-Control"] == "no-store, max-age=0"


def test_upload_validation_does_not_enqueue_work(client, api_headers, monkeypatch) -> None:
    monkeypatch.setattr(main, "api_key_is_configured", lambda: True)
    missing = client.post("/api/jobs", headers=api_headers)
    unsupported = client.post(
        "/api/jobs",
        data={"audio": (BytesIO(b"notes"), "notes.txt")},
        content_type="multipart/form-data",
        headers=api_headers,
    )
    empty = client.post(
        "/api/jobs",
        data={"audio": (BytesIO(b""), "empty.wav")},
        content_type="multipart/form-data",
        headers=api_headers,
    )

    assert missing.status_code == 400
    assert unsupported.status_code == 415
    assert empty.status_code == 400


def test_unknown_job_identifiers_are_not_disclosed(client) -> None:
    malformed = client.get("/api/jobs/not-a-job")
    unknown = client.get("/api/jobs/" + ("0" * 32))

    assert malformed.status_code == 404
    assert unknown.status_code == 404
    assert malformed.get_json()["error"]["code"] == "JOB_NOT_FOUND"
    assert unknown.get_json()["error"]["code"] == "JOB_NOT_FOUND"
