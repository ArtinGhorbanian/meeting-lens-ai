from __future__ import annotations

import re
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]


def read_frontend() -> tuple[str, str, str]:
    html = (ROOT / "templates" / "index.html").read_text(encoding="utf-8")
    script = (ROOT / "static" / "script.js").read_text(encoding="utf-8")
    styles = (ROOT / "static" / "style.css").read_text(encoding="utf-8")
    return html, script, styles


def test_dom_identifiers_are_unique_and_javascript_references_exist() -> None:
    html, script, _styles = read_frontend()
    html_ids = re.findall(r'\bid="([^"]+)"', html)
    js_ids = set(re.findall(r'\$\("#([^"]+)"\)', script))

    assert len(html_ids) == len(set(html_ids))
    assert js_ids <= set(html_ids)


def test_frontend_avoids_unsafe_html_execution_sinks() -> None:
    html, script, _styles = read_frontend()

    forbidden_script_sinks = (
        "innerHTML",
        "outerHTML",
        "insertAdjacentHTML",
        "document.write",
        "eval(",
        "new Function",
    )
    assert not any(token in script for token in forbidden_script_sinks)
    assert re.search(r"\son[a-z]+\s*=", html, flags=re.IGNORECASE) is None


def test_local_favicon_is_present_and_valid_svg() -> None:
    html, _script, _styles = read_frontend()
    favicon = ROOT / "static" / "favicon.svg"

    assert "filename='favicon.svg'" in html
    assert favicon.is_file()
    assert ElementTree.parse(favicon).getroot().tag.endswith("svg")


def test_job_creation_has_private_review_request_header_and_bounded_waits() -> None:
    _html, script, _styles = read_frontend()
    job_post = re.search(
        r'fetch\("/api/jobs",\s*\{(?P<options>.*?)\n\s*\}\);',
        script,
        flags=re.DOTALL,
    )

    assert job_post is not None
    assert 'method: "POST"' in job_post.group("options")
    assert '"X-AIONEX-Request": "1"' in job_post.group("options")
    assert '"X-AIONEX-Idempotency-Key": state.uploadAttempt.key' in job_post.group("options")
    assert "function createIdempotencyKey()" in script
    assert "const UPLOAD_TIMEOUT_MS = 60_000" in script
    assert "const POLL_REQUEST_TIMEOUT_MS = 15_000" in script
    assert "const JOB_MONITOR_TIMEOUT_MS = 20 * 60 * 1000" in script
    assert "const POLL_MAX_DELAY_MS = 5_000" in script
    assert script.count("new AbortController()") >= 3
    assert "function stopWaitingForJob()" in script
    assert "server work was not canceled" in script
    assert "A retry with this unchanged file will reuse the same submission key" in script
    assert "const canRetry = error.retryable" in script


def test_recordings_require_review_and_explicit_analysis() -> None:
    html, script, _styles = read_frontend()
    stopped_handler = re.search(
        r"async function handleRecordingStopped\(\) \{(?P<body>.*?)\n\}\n\n"
        r"async function cleanupMicrophone",
        script,
        flags=re.DOTALL,
    )

    assert '<option value="0" selected>Off' in html
    assert 'id="recording-preview"' in html
    assert 'id="recording-audio-preview"' in html
    assert 'id="analyze-recording"' in html
    assert "obtain participant consent or another lawful basis" in html
    assert "does not submit by itself" in html
    assert stopped_handler is not None
    assert "submitAudio(" not in stopped_handler.group("body")
    assert 'elements.analyzeRecording.addEventListener("click"' in script
    assert 'submitAudio(state.selectedFile, "recording")' in script
    assert "state.recordingStartPending" in script


def test_private_review_privacy_cost_and_accuracy_copy_is_truthful() -> None:
    html, _script, _styles = read_frontend()

    assert "Privately maintained by AIONEX during rights review" in html
    assert "Not for redistribution." in html
    assert "Audio and vocabulary hints pass through this local server to OpenAI" in html
    assert "API usage may consume paid quota" in html
    assert "Review AI-generated output before relying on it" in html
    assert "Your API key stays on the local server" in html
    assert "Your API key never enters the browser" not in html
    assert "Key insight detected" not in html
    assert "2 actions ready to track" not in html


def test_accessibility_responsive_and_performance_contracts() -> None:
    html, script, styles = read_frontend()

    assert '<span class="sr-only">Search transcript</span>' in html
    assert 'id="result-title" tabindex="-1"' in html
    assert 'id="recording-state" role="status" aria-live="polite"' in html
    assert 'id="silence-meter" role="progressbar"' in html
    assert 'dir="auto"' in html
    assert 'step.setAttribute("aria-current", "step")' in script
    assert "prefers-reduced-motion: reduce" in styles
    assert "content-visibility: auto" in styles
    assert "const TRANSCRIPT_SEARCH_DELAY_MS = 140" in script
    assert "Math.min(2, window.devicePixelRatio || 1)" in script
    assert re.search(r"\.input-tab,.*?min-height:\s*44px", styles, flags=re.DOTALL)
    assert "outline: 3px solid var(--focus)" in styles


def test_processing_and_health_state_lock_source_controls() -> None:
    _html, script, _styles = read_frontend()

    assert (
        "const canAnalyze = state.serviceReady && !state.isProcessing && "
        "Boolean(state.selectedFile)" in script
    )
    assert (
        "elements.startRecording.disabled = state.isProcessing || "
        "state.recordingStartPending || !state.serviceReady" in script
    )
    assert "elements.audioFile.disabled = state.isProcessing" in script
    assert "elements.meetingContext.disabled = locked" in script
    assert "elements.inputTabs.forEach((tab) => { tab.disabled = locked; })" in script
    assert "if (state.result) clearDisplayedResult()" in script
