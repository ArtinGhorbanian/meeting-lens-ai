# Security model

Privately maintained by AIONEX during rights review.

## Scope and assumptions

This threat model covers the current single-user, single-process, loopback-first
engineering build. It assumes the local operating-system account and machine are
trusted enough to hold an API credential and authorized meeting data. It does not
assume transcripts, uploaded media, browser input, model output, or instructions
inside meeting speech are trustworthy.

Moving the server to a network interface, sharing a machine account, adding users,
persisting jobs, or integrating another service invalidates parts of this model and
requires a new review.

## Assets

- OpenAI API key and account quota.
- Authorized meeting audio/video and vocabulary hints.
- Transcript, structured report, email draft, and exports.
- Local paths, job identifiers, configuration, and terminal logs.
- Integrity of decisions, actions, owners, deadlines, quotes, and scores.
- Source and asset provenance records.

## Trust boundaries

```mermaid
flowchart LR
    subgraph device["Operator device"]
        user["Operator"]
        browser["Browser origin"]
        flask["Flask process"]
        os["OS temp + exported files"]
    end
    provider["OpenAI service boundary"]
    tools["Optional FFmpeg/FFprobe binaries"]

    user --> browser
    browser -->|"untrusted input over loopback"| flask
    flask -->|"credentialed requests"| provider
    flask -->|"scoped files"| os
    tools --> flask
```

Loopback reduces exposure but is not an identity boundary: other software running
under the device or browser context may still attempt requests.

## Threats and current controls

| Threat | Current control | Residual risk |
| --- | --- | --- |
| Cross-site paid job submission | Same-origin `Origin`/`Referer` and `Sec-Fetch-Site` checks plus `X-AIONEX-Request: 1` | Marker is not authentication; local malicious software and some non-browser clients remain in scope |
| Cost/resource exhaustion | Missing-key preflight, bounded upload/body/duration, idempotent retries, two workers plus two queued by default, `429` and bounded job retention | No user quota, cross-process limiter, provider budget cap, or server-side cancellation |
| Credential exposure | Server-side environment loading, no key in health payload, redacted common key/token log patterns, ignored env policy | Local process/environment compromise and unrecognized secret formats remain possible |
| Host-header or accidental network exposure | Trusted-host validation, enforced loopback-only binding, no debugger/reloader | Malicious software already running on the same device remains in scope |
| Malformed or disguised media | Extension allowlist, incremental size limit, lightweight signature compatibility, mandatory duration validation, shell-free bounded FFprobe invocation for compressed media | Not a full parser sandbox, malware scanner, or codec exploit defense |
| Path traversal/temp escape | Server-generated temporary names and parent-scoped deletion | OS-level compromise, races outside assumptions, and crash remnants remain possible |
| Prompt injection in speech/transcript | Transcript treated as untrusted data, system instructions reject embedded instructions, structured schema, evidence review and deterministic excerpt checks | Model behavior is probabilistic; semantic manipulation and omission remain possible |
| Fabricated attribution or deadlines | Prompts prohibit inference, no diarization assumption, evidence snippets, second-pass review, human-review copy | Correct-looking but wrong conclusions can still pass |
| Script/HTML injection in report UI | Static CSP and DOM text-node rendering; automated sink contract | Browser defects, future unsafe changes, and downloaded-file interpretation remain possible |
| Markdown/email injection | HTML/backslash escaping and single-line email subject normalization | Downstream renderers and user edits have their own behavior |
| Sensitive data persistence | Dedicated temp root, completion cleanup, stale-prefix cleanup, in-memory TTL/count pruning, API no-store | Best-effort deletion; browser downloads, backups, swap, crash dumps, and provider retention are external |
| Information leakage through errors | Stable JSON error codes and sanitized messages; redacted logging | Operators can still share raw local logs or exported data |
| Supply-chain compromise | Pinned versions, dependency audit workflow, minimal runtime set | Lock lacks cryptographic hashes; registries, actions, optional binaries, and future updates need review |

## Browser response policy

The server sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, same-origin resource policy, a restrictive
permissions policy, and a CSP limited to local scripts/styles/connections with
blob media and data images/fonts. API responses are `no-store`.

Microphone permission remains a browser/operator decision. The CSP does not govern
provider requests because only the server contacts OpenAI.

## Privacy and retention model

Data path:

1. Browser-selected or recorded bytes are posted to the local server.
2. The server stores a temporary copy and may create converted chunks.
3. Audio/chunks and vocabulary hints are sent to OpenAI for transcription.
4. Timestamped transcript/evidence and draft analysis are sent to OpenAI for
   structured analysis and optional review.
5. Results live in server memory and browser memory; operator exports persist.

Provider retention and training/data-control behavior follow the operator's OpenAI
account and current service terms. The application does not inspect or enforce
those account settings.

## Out-of-scope guarantees

The build does not claim HIPAA, GDPR, SOC 2, ISO 27001, PCI DSS, FERPA, legal
recording-consent, or other regulatory compliance. It does not provide encryption
at rest, secure deletion, identity assurance, speaker verification, non-repudiation,
availability, disaster recovery, or forensic audit trails.

## Required review for network or multi-user use

Before any shared deployment, define identity and authorization, CSRF/session
protection, TLS and proxy trust, per-tenant isolation, durable encrypted storage,
queue ownership/cancellation, rate and cost limits, secret management, malware
handling, observability redaction, data retention/deletion, backups, incident
response, provider/data-residency obligations, and a supported production server.

## Validation cadence

Re-run the model after a change to routes, headers, bind configuration, file
parsing, job execution, storage, logging, prompts, models, provider settings,
exports, dependencies, or repository visibility. Follow [SECURITY.md](../SECURITY.md)
for reporting and [RIGHTS_REVIEW.md](RIGHTS_REVIEW.md) for provenance boundaries.
