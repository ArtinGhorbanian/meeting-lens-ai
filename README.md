![Meeting Lens AI private engineering-review banner](docs/assets/repository-banner.svg)

# Meeting Lens AI

Turn authorized meeting audio into a time-coded transcript and a structured,
reviewable brief covering decisions, actions, owners, deadlines, commitments,
risks, and follow-up.

> [!IMPORTANT]
> **Private rights-review build. Not for redistribution.** Project origin,
> authorship, contributor permissions, and application-asset provenance remain
> under review. No project-wide license is currently asserted. See
> [Rights and provenance review](docs/RIGHTS_REVIEW.md).

Privately maintained by AIONEX during rights review.

## What the product does

Meeting Lens AI provides a local browser workspace backed by Flask. The browser
uploads audio to the loopback server; the server sends required audio, vocabulary
hints, and transcript evidence to OpenAI for transcription and structured
analysis. It is a local application, not an offline processor.

- Upload MP3, MP4, MPEG, MPGA, M4A, WAV, or WebM, or record in the browser.
- Review a recording locally before explicitly choosing **Analyze**.
- Generate a timestamped transcript through `whisper-1`.
- Produce a Pydantic-validated report with evidence-aware summaries, decisions,
  actions, commitments, deadlines, risks, gaps, and a follow-up plan.
- Optionally run a second structured review pass to remove unsupported claims.
- Search the transcript, review evidence, mark actions locally, print, and export
  Markdown, JSON, or timestamped text.

AI output can be wrong. Operators must compare high-impact claims with the source
recording and transcript before relying on them.

## Current interface

![Meeting Lens AI desktop workspace with an unconfigured placeholder key](docs/assets/screenshots/app-desktop.jpg)

The checked-in screenshots use a placeholder API key and contain no meeting data.
See the [capture record](docs/assets/screenshots/README.md) and
[asset provenance](docs/assets/ASSET_PROVENANCE.md).

## Trust boundary

```text
Browser on this device
        │  same-origin upload + idempotency key
        ▼
Loopback-only Flask server ──► scoped OS temp / in-memory job state
        │
        ├──► OpenAI transcription API (audio + optional vocabulary hints)
        └──► OpenAI Responses API (transcript evidence)
```

The API key stays server-side. The server rejects non-loopback binding, validates
trusted hosts and request provenance, bounds admitted work, and deduplicates an
unchanged retry after an uncertain upload response. These controls do not turn the
Flask development server into a shared or production service.

## Requirements

- Python 3.12
- An OpenAI API key with access to the configured models
- FFprobe on `PATH` for compressed audio/video duration validation
- FFmpeg on `PATH` for inputs over 24 MB
- A modern browser for recording and the web interface

WAV duration is validated without FFprobe. The OpenAI transcription API has a
25 MB file limit; this app uses a 24 MB safety margin and chunks larger accepted
files locally.

## Private local setup

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --disable-pip-version-check -r requirements-lock.txt
Copy-Item .env.example .env
```

Edit only the untracked `.env` file and replace the placeholder:

```dotenv
OPENAI_API_KEY=your_openai_api_key_here
```

Start the loopback server:

```powershell
python main.py --no-browser
```

Open `http://127.0.0.1:5000`. Do not commit `.env`, put the key in browser code,
or process audio without permission and an appropriate lawful basis. API usage may
consume paid quota, and provider retention follows the operator's OpenAI account
settings.

## CLI

The same pipeline can process an authorized local file without the browser:

```powershell
python main.py C:\path\to\meeting.wav --output output
```

The CLI writes `transcript.txt`, `summary.md`, and `result.json`. Those exports
persist outside server cleanup and must be secured or deleted separately.

## Configuration

All settings are server-side. Invalid bounded values fail closed with a named
configuration error.

| Setting | Default | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | placeholder in example only | Required credential; never sent to the browser |
| `TRANSCRIPTION_MODEL` | `whisper-1` | Timestamp-capable transcription model |
| `SUMMARY_MODEL` | `gpt-5.6-sol` | Structured analysis model |
| `TRANSCRIPTION_LANGUAGE` | empty | Optional language hint |
| `ANALYSIS_REVIEW_ENABLED` | `true` | Enable the second structured evidence-review pass |
| `ANALYSIS_REASONING_EFFORT` | `medium` | `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, or `max` |
| `WEB_HOST` | `127.0.0.1` | Must resolve to a loopback host |
| `WEB_PORT` | `5000` | Local port, from 1 to 65535 |
| `WEB_TRUSTED_HOSTS` | empty | Optional extra trusted host names for local routing |
| `MAX_UPLOAD_MB` | `200` | Maximum uploaded file bytes |
| `MAX_AUDIO_DURATION_MINUTES` | `180` | Server-verified duration ceiling |
| `JOB_WORKERS` | `2` | Worker threads, bounded from 1 to 8 |
| `MAX_QUEUED_JOBS` | `2` | Additional admitted queued jobs, bounded from 0 to 32 |
| `JOB_TTL_SECONDS` | `3600` | Finished in-memory result retention |
| `MAX_FINISHED_JOBS` | `30` | Finished in-memory result cap |
| `TEMP_ARTIFACT_TTL_SECONDS` | `86400` | Age threshold for scoped crash-remnant cleanup |

## Verification

The test suite is offline and rejects socket access. It covers core transforms,
routes, origin checks, bounded admission, cleanup, media signatures and duration,
idempotent upload retry, safe exports, configuration, and static UI contracts.

```powershell
$env:OPENAI_API_KEY = 'placeholder'
$env:PYTEST_DISABLE_PLUGIN_AUTOLOAD = '1'
python -m compileall -q main.py tests
python -m ruff check .
python -m ruff format --check .
python -m bandit -q -r main.py -x tests
python -m pytest -q
node --check static\script.js
python -m pip_audit -r requirements-lock.txt --no-deps --disable-pip
```

No live paid-provider integration claim is made by these offline checks.

## Documentation map

| Topic | Document |
| --- | --- |
| Architecture and data flow | [Architecture](docs/ARCHITECTURE.md) |
| Implementation details | [Technical deep dive](docs/TECHNICAL_DEEP_DIVE.md) |
| Operator journeys and failure paths | [User flows](docs/USER_FLOWS.md) |
| Threats and controls | [Security model](docs/SECURITY_MODEL.md) |
| Engineering transformation | [Case study](docs/CASE_STUDY.md) |
| Demonstration plan | [Demo script](docs/DEMO_SCRIPT.md) |
| Adaptation hypotheses | [Client adaptation ideas](docs/CLIENT_ADAPTATION_IDEAS.md) |
| Decisions | [Architecture decision records](docs/DECISIONS/README.md) |
| Vulnerability reporting | [Security policy](SECURITY.md) |
| Dependency and asset inventory | [Third-party notices](THIRD_PARTY_NOTICES.md) |
| Rights gate | [Rights and provenance review](docs/RIGHTS_REVIEW.md) |
| Planned work | [Roadmap](ROADMAP.md) |

## Known limitations

- Rights, chain of title, product-name clearance, and existing inline SVG
  provenance are unresolved; public release is blocked.
- No authentication, accounts, TLS, durable queue, cross-process rate limit,
  server-side cancellation, or multi-tenant isolation exists.
- Flask's development server is intentionally loopback-only and is not a
  production serving layer.
- FFprobe/FFmpeg are external system dependencies and are not bundled or audited
  by this repository.
- There is no speaker diarization; first-person statements do not establish a
  person's identity.
- Model and transcription results can be incomplete or wrong despite structured
  validation and the optional review pass.
- Temporary deletion is best effort. Crash remnants are purged after the
  configured TTL on a later health check, submission, or restart, not securely
  erased immediately.
- The dependency lock pins versions but does not contain cryptographic hashes.
- A live OpenAI request was deliberately not made during automated validation.

## Contributing and support

This repository is private during rights review. Before proposing changes, read
[Contributing](CONTRIBUTING.md), [Code of conduct](CODE_OF_CONDUCT.md), and
[Support](SUPPORT.md). Do not place credentials, meeting content, personal data,
private agreements, or unclear-origin assets in issues or pull requests.

No project-wide license or redistribution permission is granted by this README.
