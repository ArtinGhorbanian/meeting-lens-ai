# Contributing

Privately maintained by AIONEX during rights review.

This project is private-only and not cleared for redistribution. There is no
project-wide open-source license. Do not copy, fork, publish, redistribute, or
submit material unless a repository administrator has confirmed both your access
and the applicable contribution terms in writing.

## Before contributing

Every contributor must disclose, as applicable:

- who authored the change and whether anyone else contributed;
- employer, client, school, competition, grant, or contractual obligations;
- starter code, templates, snippets, generated content, and third-party assets;
- prior submissions or publications of the same or related material;
- AI-assisted work that requires human verification or attribution; and
- any dependency, model, dataset, font, icon, audio, or inline SVG introduced.

Do not contribute confidential information, personal data, customer material,
recordings, transcripts, API keys, tokens, or unlicensed test fixtures. Synthetic
fixtures must be clearly identified and must not imitate a real person without
permission.

## Development workflow

1. Start from the current default branch and keep the change narrowly scoped.
2. Use Python 3.12 and install the locked development environment with
   `python -m pip install -r requirements-dev.txt`.
3. Keep the default server loopback-only. Use a placeholder key for offline route
   tests; do not make paid API calls unless the test plan explicitly authorizes
   them.
4. Update tests and documentation with behavior changes.
5. Run:

   ```text
   python -m compileall -q main.py tests
   python -m ruff check .
   python -m ruff format --check .
   python -m pytest -q
   node --check static/script.js
   python -m pip_audit -r requirements-lock.txt --no-deps --disable-pip
   ```

6. Review the patch for secrets, personal data, unsafe HTML execution sinks,
   misleading claims, and accidental rights assertions.

## Pull requests

Use the pull-request template. Explain the user-facing outcome, security/privacy
impact, verification performed, and provenance of every new asset or substantial
source. A passing automated check is necessary but not sufficient for acceptance.
Rights review remains a separate gate.

Do not add `LICENSE`, copyright, authorship, ownership, or public-release language
without an evidence-backed rights decision recorded by an authorized reviewer.

## Code expectations

- Prefer explicit, testable behavior and small functions.
- Preserve the server-side credential boundary and safe text rendering.
- Fail closed for invalid configuration, media, host, and request provenance.
- Keep queues, waits, uploads, model output, and storage bounded.
- Treat transcripts as untrusted data, including instructions embedded in them.
- Make accessibility and reduced-motion behavior part of acceptance criteria.

Participation is also governed by [the code of conduct](CODE_OF_CONDUCT.md) and
[the rights review](docs/RIGHTS_REVIEW.md).
