# Roadmap

Privately maintained by AIONEX during rights review.

Roadmap items are hypotheses, not commitments. Public distribution is blocked
until the rights gate in [docs/RIGHTS_REVIEW.md](docs/RIGHTS_REVIEW.md) is resolved.

## Gate 0 — rights and provenance

- Recover or document source origin and repository history.
- Obtain authorship and contributor attestations.
- Resolve employer, client, school, competition, grant, and prior-submission
  obligations.
- Trace starter code, templates, snippets, and every inline SVG or replace each
  unresolved asset with independently documented work.
- Record an explicit license decision; do not infer one from private access.

## Gate 1 — reproducible private validation

- Run all automated checks from a clean clone on Python 3.12.
- Add browser-driven accessibility and responsive-layout verification when a
  compatible browser harness is available.
- Exercise upload and recording flows with a clearly labeled synthetic fixture.
- With explicit account and cost authorization, validate one end-to-end OpenAI
  request and record model/date/configuration without retaining meeting content.
- Test FFmpeg/FFprobe behavior for representative large MP3, MP4, M4A, and WebM
  inputs on Windows, macOS, and Linux.
- Add dependency license and vulnerability review to the release checklist.

## Gate 2 — operational hardening, if the scope expands

- Replace the Flask development server with a reviewed production topology.
- Add authenticated users, authorization, CSRF protection, TLS termination,
  durable bounded jobs, cancellation semantics, and per-user quotas before any
  shared or network service.
- Define encryption, retention, deletion, audit, backup, incident response, and
  data-residency requirements with privacy counsel where needed.
- Add explicit provider-data controls and model/version compatibility tests.
- Evaluate malware scanning and media sandboxing for untrusted uploads.

## Product exploration, after clearance

- Optional speaker diarization with visible uncertainty and correction tools.
- Editable decisions/actions with a provenance trail back to transcript evidence.
- User-controlled redaction before export or provider submission.
- Localizable interface copy and right-to-left visual QA.
- Integrations designed around least privilege and explicit, reversible export.

## Not planned for the private review build

- Public sign-up, public API, anonymous uploads, or internet exposure.
- Claims of perfect transcription, legal compliance, or autonomous decision
  accuracy.
- Customer data collection, analytics, or telemetry without a separate decision.
