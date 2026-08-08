# Architecture decision records

Privately maintained by AIONEX during rights review.

These records explain current engineering choices; they do not establish
authorship, ownership, licensing, or public-release permission.

| ADR | Status | Decision |
| --- | --- | --- |
| [0001](0001-local-loopback-application.md) | Accepted for private review | Keep the application local and loopback-first |
| [0002](0002-bounded-in-memory-jobs.md) | Accepted for private review | Use a bounded in-memory job executor |
| [0003](0003-timestamped-structured-analysis.md) | Accepted for private review | Use timestamped transcription and schema-constrained analysis |
| [0004](0004-human-review-before-reliance.md) | Accepted for private review | Require explicit submission and human review |
| [0005](0005-private-only-rights-gate.md) | Accepted | Block redistribution until rights evidence is complete |

## Format

New records use the next four-digit number and contain context, decision,
consequences, alternatives, security/privacy effects, and conditions that should
trigger reconsideration. Do not rewrite accepted history to make a later choice
look inevitable; supersede it with a linked record.
