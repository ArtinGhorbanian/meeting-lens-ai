# Support

Privately maintained by AIONEX during rights review.

Meeting Lens AI is a private engineering-review build with no commercial support
commitment, uptime target, warranty, or public release channel.

## Where to ask

- Reproducible product defects: use the repository bug-report form.
- Bounded improvement proposals: use the feature-request form.
- Setup or usage questions that contain no sensitive data: use the question form.
- Security concerns: follow [SECURITY.md](SECURITY.md), not an ordinary issue.
- Rights, authorship, provenance, or redistribution questions: contact a repository
  administrator privately and reference [the rights review](docs/RIGHTS_REVIEW.md).

Before opening an issue, remove API keys, tokens, file-system usernames, meeting
audio, transcript excerpts, customer names, and other personal or confidential
data. Share the Python version, operating system, command, sanitized error code,
and a minimal reproduction. The terminal logger intentionally redacts common
secret and path patterns, but operators must still inspect logs before sharing.

## Self-service checks

1. Confirm Python 3.12 is active and dependencies were installed from
   `requirements-lock.txt` or `requirements-dev.txt`.
2. Confirm `OPENAI_API_KEY` is configured server-side and that the selected models
   are available to the account.
3. Open `/api/health` locally and review readiness, FFmpeg/FFprobe availability,
   models, and configured limits.
4. For files over 24 MB, confirm both FFmpeg and FFprobe are on `PATH`.
5. Keep the server loopback-bound while troubleshooting.

Never send a real recording merely to demonstrate a defect. Prefer a small,
authorized synthetic audio fixture and state clearly that it is synthetic.
