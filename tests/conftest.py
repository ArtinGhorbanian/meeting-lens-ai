from __future__ import annotations

import os
import socket
from concurrent.futures import Future
from pathlib import Path
from typing import Any

import pytest

os.environ["OPENAI_API_KEY"] = "placeholder"

import main  # noqa: E402


class UnexpectedExecutor:
    def submit(self, *args: Any, **kwargs: Any):
        raise AssertionError("A background job was submitted unexpectedly")


class CaptureExecutor:
    def __init__(self):
        self.calls: list[tuple[tuple[Any, ...], dict[str, Any]]] = []
        self.futures: list[Future[Any]] = []

    def submit(self, *args: Any, **kwargs: Any) -> Future[Any]:
        future: Future[Any] = Future()
        self.calls.append((args, kwargs))
        self.futures.append(future)
        return future


class FailingExecutor:
    def submit(self, *args: Any, **kwargs: Any):
        raise RuntimeError("synthetic submit failure")


@pytest.fixture(autouse=True)
def isolate_runtime(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    original_config = dict(main.app.config)
    with main.jobs_lock:
        main.jobs.clear()
        main.idempotency_jobs.clear()
    main.job_admission.reset_for_testing()
    runtime_temp = tmp_path / "runtime-temp"
    main.app.config.update(
        TESTING=True,
        JOB_EXECUTOR=UnexpectedExecutor(),
        JOB_ADMISSION=main.AdmissionController(4),
        TEMP_ROOT=runtime_temp,
        MAX_FILE_BYTES=main.MAX_UPLOAD_BYTES,
        MAX_CONTENT_LENGTH=main.MAX_REQUEST_BYTES,
        MAX_UPLOAD_MB=main.MAX_UPLOAD_MB,
        MAX_AUDIO_DURATION_SECONDS=main.MAX_AUDIO_DURATION_SECONDS,
        JOB_TTL_SECONDS=main.JOB_TTL_SECONDS,
        MAX_FINISHED_JOBS=main.MAX_FINISHED_JOBS,
        TRUSTED_HOSTS=["localhost", "127.0.0.1", "[::1]"],
    )
    monkeypatch.setattr(
        socket,
        "create_connection",
        lambda *args, **kwargs: (_ for _ in ()).throw(
            AssertionError("Network access is forbidden in tests")
        ),
    )
    yield
    admission = main.app.config.get("JOB_ADMISSION")
    executor = main.app.config.get("JOB_EXECUTOR")
    for future in getattr(executor, "futures", []):
        if not future.done():
            future.cancel()
    with main.jobs_lock:
        main.jobs.clear()
        main.idempotency_jobs.clear()
    if isinstance(admission, main.AdmissionController) and admission.active:
        admission.reset_for_testing()
    main.app.config.clear()
    main.app.config.update(original_config)


@pytest.fixture
def client():
    return main.app.test_client()


@pytest.fixture
def api_headers() -> dict[str, str]:
    return {
        "X-AIONEX-Request": "1",
        "X-AIONEX-Idempotency-Key": "test-idempotency-key-0001",
        "Origin": "http://localhost",
        "Sec-Fetch-Site": "same-origin",
    }


@pytest.fixture
def capture_executor() -> CaptureExecutor:
    executor = CaptureExecutor()
    main.app.config["JOB_EXECUTOR"] = executor
    return executor
