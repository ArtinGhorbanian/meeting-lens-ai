# ADR 0001: Local, loopback-first application

- Status: Accepted for private review
- Date: 2026-08-08

## Context

Meeting audio, transcripts, and reports are sensitive, and the current code has no
authentication, authorization, TLS, tenant isolation, production server, or
durable storage model. The operator also needs a browser interface and server-side
OpenAI credential boundary.

## Decision

Run one Flask process on a loopback address. Keep the API key and OpenAI calls on
the server. Reject every non-loopback bind; remote or shared use requires a
different authenticated, TLS-terminated deployment architecture.

## Consequences

- Simple setup and a clear browser/server credential boundary.
- Reduced accidental network exposure.
- No remote collaboration, durable availability, or multi-user isolation.
- Local software sharing the machine/browser context remains relevant to the
  threat model.
- Any shared deployment requires a replacement architecture, not only a host flag.

## Alternatives considered

- Browser-only processing: rejected because it would move credentials/provider
  calls into an unsafe client boundary and cannot support this pipeline cleanly.
- Immediate hosted service: rejected because identity, privacy, rights, and
  production controls are unresolved.

## Revisit when

Remote users, shared machines, persistent storage, reverse proxies, desktop
packaging, or a production support commitment enters scope.
