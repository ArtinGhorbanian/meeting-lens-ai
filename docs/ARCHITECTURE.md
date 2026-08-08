# Architecture

Privately maintained by AIONEX during rights review.

Meeting Lens AI is a local, single-process Flask application with a vanilla
HTML/CSS/JavaScript client. It turns an uploaded or browser-recorded meeting into a
time-coded transcript and a structured, reviewable report by calling OpenAI from
the server. The API key never needs to enter browser code.

## System context

```mermaid
flowchart LR
    operator["Operator"]
    browser["Local browser\nHTML/CSS/JavaScript"]
    server["Local Flask process\njob API + orchestration"]
    temp["Scoped OS temporary directory\nuploads + audio chunks"]
    memory["Process memory\njob state + results"]
    openai["OpenAI APIs\ntranscription + Responses"]
    exports["Operator-selected exports\nMarkdown + JSON + TXT"]
    media_tools["FFprobe for compressed input\nFFmpeg for files over 24 MB"]

    operator --> browser
    browser -->|"same-origin HTTP"| server
    server --> temp
    server --> memory
    server -->|"audio, hints, transcript evidence"| openai
    media_tools -->|"probe compressed media / split large files"| server
    browser --> exports
```

The browser and server are local, but OpenAI processing is remote. "Local app"
must not be read as "offline processing."

## Runtime components

### Browser client

`templates/index.html`, `static/style.css`, and `static/script.js` provide upload,
recording, health/readiness, processing progress, and report views. Important
client behaviors include:

- explicit operator review before a browser recording is analyzed;
- bounded upload and poll requests plus a bounded overall monitoring window;
- source-control locking while a job is active;
- safe DOM construction through text nodes rather than HTML execution sinks;
- report/transcript tabs, transcript search, action filters, and in-browser action
  completion state;
- local downloads of Markdown, JSON, and timestamped text; and
- responsive, keyboard, focus, live-region, and reduced-motion support.

The browser can stop waiting, but that does not cancel work already running on the
server or at the provider.

### Flask boundary

`main.py` renders the application and exposes three routes:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/` | Render the local workspace with configured limits |
| `GET` | `/api/health` | Report readiness, model settings, limits, and FFmpeg/FFprobe availability |
| `POST` | `/api/jobs` | Validate, persist temporarily, and enqueue one audio job |
| `GET` | `/api/jobs/<32-hex-id>` | Return public job state and terminal result/error |

Job creation requires the `X-AIONEX-Request: 1` marker, a bounded idempotency key,
and verified same-origin browser provenance. API responses are non-cacheable JSON;
the page and API receive restrictive security headers.

### Admission and execution

A lock-protected admission controller counts uploads, queued jobs, and running
jobs. Default capacity is two workers plus two queued jobs. Accepted work runs in a
`ThreadPoolExecutor`. State is held in a lock-protected in-memory dictionary and is
bounded by a terminal-job TTL and maximum finished-job count.

This design is intentionally simple and local. It is not durable across restarts,
shared across processes, or suitable for horizontally scaled deployment.

### Media boundary

The upload path normalizes the display filename, validates the extension, writes
the body incrementally under a dedicated temporary root, enforces a byte limit,
checks a lightweight file signature, and verifies duration before provider work.
WAV files are inspected without external tools. Compressed audio/video requires
FFprobe through a shell-free, bounded subprocess call.

Files at or below 24 MB are sent directly for transcription after duration
validation. Larger accepted files additionally require FFmpeg, are decoded to mono
16 kHz audio, divided into ten-minute MP3 chunks, and checked again against the
per-request size margin.

### OpenAI boundary

The default transcription model is `whisper-1` because the application requests a
verbose JSON response with segment timestamps. The default analysis model is
configurable and currently set in code to `gpt-5.6-sol`.

For short transcripts, the server requests one Pydantic-validated structured
analysis. Long transcripts use a bounded map/reduce evidence-ledger stage before
the structured request. When enabled, a second structured request audits the draft
against evidence. Export metadata records whether that review was requested and
completed.

### Result model

The result schema includes source metadata, plain and timestamped transcript,
segments, model identifiers, counts/timing, structured analysis, review metadata,
a follow-up email draft, and inert Markdown. The front end renders sections such as
summary, scorecard, evidence moments, quotes, decisions, commitments, actions,
deadlines, disagreements, opportunities, risks, questions, information gaps,
agenda, entities, and transcript.

## Web sequence

```mermaid
sequenceDiagram
    actor Operator
    participant Browser
    participant Flask
    participant Worker
    participant OpenAI

    Browser->>Flask: GET /api/health
    Flask-->>Browser: readiness and limits
    Operator->>Browser: choose/record and review audio
    Browser->>Flask: POST /api/jobs + marker + multipart body
    Flask->>Flask: validate origin, key, capacity, size, signature, duration
    Flask-->>Browser: 202 + opaque job id
    Flask->>Worker: bounded executor submission
    Worker->>OpenAI: timestamped transcription request(s)
    OpenAI-->>Worker: transcript segments
    Worker->>OpenAI: structured analysis request
    OpenAI-->>Worker: schema-validated draft
    opt Evidence review enabled
        Worker->>OpenAI: evidence review request
        OpenAI-->>Worker: reviewed structured report
    end
    loop bounded polling
        Browser->>Flask: GET /api/jobs/{id}
        Flask-->>Browser: progress or terminal payload
    end
    Worker->>Flask: terminal in-memory result
    Worker->>Worker: remove temporary upload
    Browser->>Operator: review report and optional local export
```

## CLI path

Passing an audio path to `main.py` bypasses Flask and the browser. The CLI validates
the file, performs the same transcription and structured-analysis pipeline, and
writes `transcript.txt`, `summary.md`, and `result.json` under the chosen output
directory. Outputs are excluded from source control by policy and remain the
operator's responsibility.

## Configuration surface

Strictly parsed runtime settings include upload and audio-duration limits, worker
and queue sizes, job and temporary-artifact TTLs, finished-job count, loopback web
host and port, trusted hosts, analysis-review toggle, and reasoning effort.
Model and transcription-language settings are read server-side from the
environment. See the environment example and `/api/health` for the active state.

## Architectural limits

- Single process and in-memory state; no durable queue or cancellation protocol.
- No authentication, user accounts, authorization, tenant separation, or TLS.
- Flask's development server is not a production serving layer.
- No speaker diarization; first-person statements cannot establish an identity.
- Heuristic media signatures are not malware scanning or full codec validation.
- Model output can be wrong even after evidence checks and requires human review.
- Temporary deletion is best effort, and provider retention is external.
- Project and application-asset rights are not cleared for redistribution.
