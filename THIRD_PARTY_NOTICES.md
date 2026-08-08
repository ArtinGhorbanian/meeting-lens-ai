# Third-party notices

Privately maintained by AIONEX during rights review.

This inventory is provided for engineering review. It is not a project license,
legal advice, or permission to redistribute this repository. The absence of a
project-wide license means project source and assets remain private-only while the
rights review is open.

## Declared runtime dependencies

Versions below match `requirements.txt` and `requirements-lock.txt` at the time of
this review. Each dependency remains subject to its own license and notices.

| Package | Version | Purpose in this project | Upstream license | Upstream |
| --- | ---: | --- | --- | --- |
| Flask | 3.1.3 | Local HTTP application and routing | BSD-3-Clause | [Pallets Flask](https://github.com/pallets/flask) |
| OpenAI Python | 2.53.0 | Transcription and Responses API client | Apache-2.0 | [openai/openai-python](https://github.com/openai/openai-python) |
| Pydantic | 2.13.4 | Structured meeting-analysis schema and validation | MIT | [pydantic/pydantic](https://github.com/pydantic/pydantic) |
| python-dotenv | 1.2.2 | Local environment-file loading | BSD-3-Clause | [theskumar/python-dotenv](https://github.com/theskumar/python-dotenv) |
| pydub | 0.25.1 | Large-audio decoding, conversion, and chunking | MIT | [jiaaro/pydub](https://github.com/jiaaro/pydub) |
| Werkzeug | 3.1.8 | WSGI and HTTP utilities used directly and by Flask | BSD-3-Clause | [pallets/werkzeug](https://github.com/pallets/werkzeug) |

The locked environment also contains transitive packages. `requirements-lock.txt` is
the canonical version inventory; a distribution review must collect and preserve
the license text and notices for every locked package, including transitive
dependencies. Do not treat the table above as an exhaustive redistribution notice.

## Development-only dependencies

`requirements-dev.txt` adds Bandit, pip-audit, pytest, pytest-cov, and Ruff for
local and CI verification. They are not intended to be bundled into the runtime.
Their own licenses and dependency trees still apply to anyone redistributing the
development environment.

## Optional system software

FFmpeg and FFprobe are detected from the operator's `PATH` and are not bundled in
this repository. Compressed input requires FFprobe for duration validation; files
over 24 MB additionally require FFmpeg for chunking. FFmpeg licensing varies by
build configuration and may include LGPL or GPL obligations; review the exact
binary and enabled codecs before packaging or distribution. See
[FFmpeg legal information](https://ffmpeg.org/legal.html).

## Hosted services and platform APIs

OpenAI API usage is governed by the operator's account terms, data controls, model
availability, usage limits, and pricing in addition to the Apache-2.0 license of
the Python client. Browser MediaRecorder, Web Audio, Blob, Fetch, and related Web
APIs are platform capabilities, not code bundled by this project.

## Assets and unresolved provenance

The application contains inline SVG interface artwork whose origin has not yet
been established. Those SVGs are not assigned to AIONEX and are not cleared for
redistribution. The new code-native repository banner under
`docs/assets/repository-banner.svg` has a separate
[asset provenance record](docs/assets/ASSET_PROVENANCE.md) and does not resolve the
status of application assets. See [the rights review](docs/RIGHTS_REVIEW.md).

## Review procedure

Before any packaging or release, compare the dependency manifests with the actual
environment, run a software-composition and vulnerability scan, retrieve license
texts from authoritative upstream distributions, check copyleft and notice
obligations, document optional binaries, and obtain a rights decision for project
source and assets.
