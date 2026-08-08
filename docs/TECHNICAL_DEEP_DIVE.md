# Technical deep dive

Privately maintained by AIONEX during rights review.

## Design goal

Meeting Lens AI aims to convert speech into reviewable operational evidence without
presenting model output as ground truth. Its core contract is: preserve timing and
verbatim evidence, distinguish explicit outcomes from inference, surface missing
owners/deadlines, and require an operator to review the result.

## 1. Configuration and startup

Environment configuration is loaded before the app is constructed. Integers,
booleans, reasoning effort, hosts, and ports are allowlisted and range-checked. An
invalid setting leaves imports and health diagnostics available but prevents paid
work and normal startup. The server defaults to `127.0.0.1` and rejects every
non-loopback bind because the API has no user authentication.

The `--debug` option increases redacted log detail but never enables the Werkzeug
interactive debugger or reloader.

## 2. Upload acceptance

Job creation follows a fail-early sequence:

1. Verify the private request marker and browser provenance.
2. Reject invalid server configuration or a missing real API key.
3. Validate or recover the request idempotency key so a lost response can be
   retried without creating duplicate provider work.
4. Acquire one bounded admission lease; return `429` with `Retry-After` when full.
5. Validate filename and supported suffix.
6. Normalize source and collapse vocabulary hints to at most 500 characters.
7. Stream the upload into the app's dedicated temporary directory while enforcing
   the configured file-byte limit.
8. Detect a small set of expected container/audio signatures and ensure the suffix
   is compatible.
9. Require FFprobe for compressed media and enforce the configured duration limit
   before provider work; WAV duration is parsed locally.
10. Require FFmpeg before accepting a file over the 24 MB API margin.
11. Create an opaque 32-hex-character job identifier and submit the worker.

Every error path attempts to remove its owned temporary file and release admission.
Once submitted, ownership moves to the future callback, which handles cleanup and
release even when the future is canceled or raises unexpectedly.

## 3. Transcription

The transcription request uses `verbose_json` plus segment timestamp granularity.
An optional language code and the final 500 characters of normalized vocabulary
hints may be included. The code uses a 24 MB per-request safety margin under the
provider's nominal file limit.

Large input is decoded by pydub/FFmpeg, converted to mono 16 kHz, and split into
ten-minute, 64 kbps MP3 chunks. Each chunk receives the original hint plus a short
tail from the previous transcript to improve continuity. Chunk offsets are added
to segment timestamps before results are merged.

This is sequential chunk processing. It favors timestamp ordering and bounded
provider load over maximum throughput.

## 4. Evidence-led structured analysis

Pydantic defines a strict `MeetingAnalysis` graph covering meeting type/outcome,
summary, evidence quality, topics, participants, important sections, key points,
verbatim quote highlights, decisions, actions, commitments, deadlines,
disagreements, opportunities, follow-up, information gaps, next agenda, entities,
risks, questions, a scorecard, and sentiment.

Transcripts are wrapped as untrusted data. System instructions explicitly reject
instructions embedded in transcript content, prohibit invented owners/deadlines or
speaker identity, require proposals to remain distinct from decisions, and reserve
non-English content for exact excerpts.

- Up to 50,000 characters: request structured analysis directly.
- Above that boundary: split by lines, produce compact evidence ledgers for each
  part, and reduce oversized merged ledgers for at most three rounds.
- Request one final structured result from the merged evidence.
- If analysis review is enabled, make a second schema-constrained pass that removes
  unsupported claims and duplicates while preserving conflict and uncertainty.

If the review call fails, the evidence-grounded draft remains usable and
`analysis_meta.review_completed` is false. That is a graceful degradation, not a
claim that review succeeded.

## 5. Deterministic integrity pass

After model generation, a local pass removes quote highlights whose normalized
text is not a substring of the timestamped transcript. Unsupported evidence fields
are cleared. Score values are bounded to 0–100 and rounded to increments of five;
unavailable metrics are forced to zero.

Substring support is a useful guardrail, not semantic proof. It does not establish
correct attribution, context, translation, or completeness.

## 6. Result and export safety

The shared web/CLI result schema is versioned `2.0`. A failed analysis can retain a
partial transcript result so the operator does not lose successful transcription.
The web client renders untrusted values with DOM text nodes. Markdown export
HTML-escapes and backslash-escapes control characters, and email subjects are
collapsed to one line to prevent header injection when copied into another tool.

Browser downloads are local artifacts; they are not deleted by the server. Action
completion checkboxes are browser-session presentation state and do not modify the
result or persist to the server.

## 7. Concurrency and retention

Default concurrency is two worker threads with two additional admitted queue
slots. This bounds concurrent/queued cost exposure within one process. It does not
coordinate multiple processes or machines. Job progress and terminal results live
in a lock-protected dictionary. Terminal jobs are removed after the configured TTL
or when the maximum finished count is exceeded.

Temporary uploads are uniquely named under a dedicated directory. Removal refuses
paths outside that directory. Known stale upload/chunk prefixes older than the
configured artifact TTL are pruned on startup.

## 8. Failure semantics

Provider authentication, quota/rate limit, timeout, connection, and bad-request
exceptions map to stable, sanitized API error categories. Unexpected failures do
not return raw exception text to the browser. The logger redacts common API key,
Bearer token, full job ID, home path, and application temporary-path patterns.

The operator can stop browser polling, but the server and provider request may
continue. True end-to-end cancellation requires a separate design.

## 9. Quality strategy

The automated suite characterizes formatting, text splitting, timestamp rendering,
media validation, routes, JSON/security headers, origin controls, queue admission,
temp cleanup, configuration, safe binding, log/export sanitization, partial
failure, CLI parity, DOM references, unsafe sinks, recording review, bounded waits,
truthful copy, accessibility contracts, and processing locks.

Automated checks cannot prove visual quality, browser/device support, model
correctness, provider behavior, privacy compliance, or rights clearance. Those
remain explicit manual gates.

## 10. Known technical limitations

- No diarization or identity verification.
- No authentication, durable queue, server-side cancellation, database, or
  multi-process coordination.
- No antivirus/media sandbox.
- No guaranteed secure erasure from the file system or provider.
- Long transcripts may lose nuance during evidence reduction.
- Model and API behavior can change outside this repository.
- A live paid integration run is not implied by offline tests.
- Rights for project source and existing application SVGs remain unresolved.
