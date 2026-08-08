# Changelog

Privately maintained by AIONEX during rights review.

This file records engineering-review changes. It is not a release or rights
clearance statement. Dates use ISO 8601.

## Unreleased

### Added

- A private-review product identity and explicit privacy, consent, API-cost, and
  AI-output review guidance in the interface.
- A recording review step so captured audio is not submitted until the operator
  explicitly chooses analysis; silence auto-stop is opt-in.
- Bounded upload, polling, and overall job-monitor waits with a client-side stop
  waiting control.
- Strict runtime configuration, trusted-host validation, loopback-only binding,
  bounded worker/queue admission, job retention bounds, and scoped temporary-file
  cleanup.
- Media-signature and duration preflight checks, multipart upload headroom, JSON
  API errors, log redaction, and inert Markdown/email export handling.
- Automated characterization, route, security-hardening, and static front-end
  contract tests.
- Pinned runtime and development dependency manifests plus repository governance,
  architecture, security, rights-review, and demo documentation.

### Changed

- Strengthened accessibility, responsive layout, focus treatment, reduced-motion
  behavior, transcript-search performance, and processing-state control locking.
- Structured analysis now records whether the optional evidence-review pass was
  requested and completed.
- CLI result statistics align with the web result shape.

### Security

- Job creation now requires a same-origin request and private request marker.
- Retried uploads reuse an idempotency key instead of creating duplicate provider
  work after a lost response.
- Missing API credentials and full local queues are rejected before accepting
  paid work.
- Compressed media requires server-verified duration before provider work.
- Browser security headers restrict script, style, media, framing, referrer, and
  device-policy surfaces.

### Known limits

- No live paid API integration claim is made by this changelog.
- The application remains a single-process, single-user local tool without
  authentication or TLS.
- Project rights and inline SVG provenance remain unresolved; redistribution is
  not permitted.
