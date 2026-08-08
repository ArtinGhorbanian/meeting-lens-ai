# ADR 0003: Timestamped, schema-constrained analysis

- Status: Accepted for private review
- Date: 2026-08-08

## Context

A free-form summary is difficult to validate and easy to overstate. Reviewers need
timestamps, verbatim evidence, consistent categories, explicit missing values, and
a way to distinguish proposals, decisions, commitments, and analytical inference.

## Decision

Use `whisper-1` verbose JSON transcription with segment timestamps. Feed a
timestamped transcript—or a bounded evidence-ledger reduction for long input—into
the OpenAI Responses API with a Pydantic `MeetingAnalysis` schema. Optionally run a
second schema-constrained evidence review, then apply deterministic excerpt and
score normalization.

Set `store=False` on analysis requests. Record the configured models and whether
the evidence review was requested/completed in the result.

## Consequences

- Stable report fields and stronger local validation.
- Reviewers can trace many high-impact fields back to transcript excerpts.
- Multiple model calls increase latency and cost, particularly for long meetings
  and the review pass.
- No diarization means first-person statements cannot identify a speaker.
- Substring evidence checks cannot prove interpretation or context.
- Long-input reduction can omit nuance.

## Alternatives considered

- Free-form Markdown generation: rejected as the primary representation because
  downstream validation and rendering would be weaker.
- One-pass analysis only: available as configuration, but the default review pass
  provides a useful independent correction opportunity.
- Word-level timestamps: not selected; segment timing is sufficient for the current
  review interface and result size.

## Revisit when

Model support, provider limits, cost targets, diarization, evaluation evidence, or
the report schema changes materially.
