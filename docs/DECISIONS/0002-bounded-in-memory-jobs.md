# ADR 0002: Bounded in-memory jobs

- Status: Accepted for private review
- Date: 2026-08-08

## Context

Transcription and structured analysis are long-running, paid operations. A
synchronous request would keep the browser connection open, while an unbounded
thread pool or queue could amplify API cost and consume memory/disk.

## Decision

Return an opaque job identifier after validation and execute work in a bounded
`ThreadPoolExecutor`. Count uploading, queued, and running work through an atomic
admission controller. Keep job state in a lock-protected process dictionary and
prune terminal records by age and count.

Default capacity is two worker threads plus two queued jobs.

## Consequences

- The browser can show progress through polling without an unbounded HTTP request.
- One process has a deterministic upper bound on admitted work.
- Jobs and results disappear on restart and cannot be shared across processes.
- Browser "Stop waiting" does not cancel server/provider work.
- A queue-full response is visible and retryable rather than silently accumulating.

## Alternatives considered

- Synchronous processing: simpler, but brittle for long provider calls.
- External durable queue: appropriate for a future shared service, but adds storage,
  identity, retention, cancellation, and operational obligations beyond the local
  build.
- Unbounded executor: rejected because it creates avoidable cost and resource risk.

## Revisit when

Durability, true cancellation, multiple processes, multiple users, per-user
quotas, or reliable recovery is required.
