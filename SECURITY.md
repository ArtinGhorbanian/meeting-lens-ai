# Security policy

Privately maintained by AIONEX during rights review.

This repository is a private engineering-review build. It is not cleared for
redistribution or production use. Rights status does not reduce the importance of
responsible vulnerability handling.

## Reporting a vulnerability

Do not disclose a suspected vulnerability in a public issue, discussion, log, or
screen recording.

1. If the repository's **Report a vulnerability** control is available, use that
   private GitHub channel.
2. Otherwise, contact a repository administrator through the existing private
   collaboration channel and ask for a secure reporting path before sending
   exploit details, credentials, personal data, or meeting content.
3. Include the affected revision, environment, reproduction steps, impact, and a
   minimal redacted proof of concept.

No response-time or remediation-time SLA is promised during private review. A
maintainer should acknowledge the report privately, validate it, agree on a
disclosure plan, and avoid exposing reporter identity or sensitive evidence.

## Supported state

Only the current default branch is evaluated. No released version is currently
declared supported, and no build is approved for public or multi-tenant operation.

## Intended deployment boundary

Meeting Lens AI is designed as a single-user, loopback-bound local application.
The browser sends audio to the local Flask server, and the server sends audio,
vocabulary hints, transcripts, and analysis inputs to OpenAI. It is not an offline
processor.

- Keep `WEB_HOST` on a loopback address. The application rejects every
  non-loopback bind because it has no user authentication.
- Never place the development server directly on the public internet.
- Use only recordings that the operator is authorized to process.

## Credential and data handling

- Store `OPENAI_API_KEY` only in an untracked environment file or process
  environment. Never put it in client-side code, screenshots, logs, tests, issues,
  or commits.
- Treat meeting audio, vocabulary hints, transcripts, reports, and generated email
  drafts as sensitive. OpenAI account retention and data-control settings apply to
  provider-side processing.
- Uploaded audio is held in a dedicated local temporary directory and deletion is
  attempted after a job finishes. Crash remnants are age-pruned after the
  configured TTL on a later health check, submission, or restart; this is not a
  guarantee of secure erasure.
- Completed and failed job metadata/results live in process memory and are pruned
  by age and count. Stopping the process clears that memory.
- Exported Markdown, JSON, and text files persist wherever the operator saves them
  and must be protected separately.

## Implemented safeguards

The current code includes strict configuration parsing, loopback-first binding,
trusted-host validation, request-size and audio-duration limits, file-signature
checks, a bounded worker/queue admission controller, same-origin checks plus a
custom request marker and idempotency key for job creation, JSON API errors,
restrictive browser security headers, redacted application logging,
temporary-path scoping, and inert Markdown/email export handling. Compressed
media requires FFprobe so the duration boundary is verified before provider work.

These controls reduce risk but do not replace authentication, authorization,
malware scanning, a production WSGI server, encrypted transport, audit logging,
rate limiting across processes, or a formal privacy/compliance review.

## Verification before sharing a revision

- Run the automated test, lint, format, compile, dependency-audit, and JavaScript
  syntax checks used by CI.
- Scan the complete candidate commit and history for credentials and sensitive
  meeting data.
- Confirm `.env`, local outputs, temporary files, editor state, and private audit
  artifacts are untracked.
- Revisit [the detailed security model](docs/SECURITY_MODEL.md) when the network,
  identity, storage, provider, or deployment boundary changes.
