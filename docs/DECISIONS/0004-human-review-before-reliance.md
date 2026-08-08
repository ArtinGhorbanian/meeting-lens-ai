# ADR 0004: Explicit submission and human review

- Status: Accepted for private review
- Date: 2026-08-08

## Context

Recording can capture people unexpectedly, model/API calls may incur cost, and
structured output can be wrong even when it appears authoritative. Automatic
submission after recording or silent presentation of model estimates would reduce
operator control.

## Decision

Stop browser recordings at a local preview and require a separate **Analyze
recording** action. Keep silence auto-stop off by default. Show provider processing,
permission, cost, retention, and AI-review language before submission. Label
scorecards as model estimates and preserve explicit unknown/not-specified values.

Bound browser upload and polling waits. A browser stop-waiting action must say that
it does not cancel server work.

## Consequences

- Operators can listen to or discard a recording before paid processing.
- The workflow has more steps, but those steps carry meaningful consent and cost
  information.
- Human review is an interface and process requirement; the software cannot prove
  that a reviewer understood or verified every result.

## Alternatives considered

- Submit automatically on stop: rejected because it conflates capture with
  provider disclosure and cost authorization.
- Present output without caveats: rejected because structured model output can
  create false confidence.

## Revisit when

Server-side cancellation, granular consent, organization policy, redaction, or a
formal reviewer/approval workflow is added.
