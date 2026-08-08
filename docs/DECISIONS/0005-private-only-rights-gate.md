# ADR 0005: Private-only rights gate

- Status: Accepted
- Date: 2026-08-08

## Context

The workspace does not provide source-control history, repository origin,
authorship attestations, contributor terms, employer/client clearance, prior
submission records, starter-code provenance, or provenance for existing inline SVG
artwork. Possession and maintenance do not establish ownership or redistribution
rights.

## Decision

Keep the repository private and prohibit redistribution. Do not add a project-wide
license, copyright claim, sole-author statement, competition disclosure, public
release claim, or representation that AIONEX built, created, or owns the project.

Use only this approved statement:

> Privately maintained by AIONEX during rights review.

Track the evidence required to close the gate in `docs/RIGHTS_REVIEW.md`.

## Consequences

- Engineering review, security remediation, and private validation may continue.
- Public repositories, packages, demos, marketing, customer delivery, and reuse of
  unresolved application assets remain blocked.
- The dependency license inventory cannot substitute for rights in project source
  or assets.

## Alternatives considered

- Apply a permissive license based on apparent project intent: rejected because no
  evidence supports granting those rights.
- Assert sole ownership from workspace possession: rejected as unsupported.
- Invent a competition disclosure: rejected because no competition evidence is
  available.

## Revisit when

An authorized reviewer has evidence covering origin, authorship, contributors,
contractual obligations, prior submissions, starter material, application assets,
dependencies, and names/marks, and records a defined clearance decision.
