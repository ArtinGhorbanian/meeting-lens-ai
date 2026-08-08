# Documentation asset provenance

Privately maintained by AIONEX during rights review.

This record distinguishes documentation assets generated during the private review
from unresolved artwork already present in the application. It is a provenance
note, not a license or ownership determination.

## `repository-banner.svg`

- Created: 2026-08-08
- Method: newly generated, code-native SVG markup in the current documentation
  task from a textual requirement for a Meeting Lens AI private-review banner.
- Inputs: product name, the required label "Private engineering review · AIONEX,"
  and an abstract signal/evidence concept.
- External assets: none embedded, linked, traced, or downloaded.
- Application-artwork reuse: no existing application SVG geometry was used as a
  source.
- Fonts: no font file is bundled; SVG text declares common platform-family
  fallbacks.
- Scripts/raster data: none.

This evidence supports distinguishing the banner's generation event from older
application artwork. It does not by itself settle copyright, trademark, AI-output,
contractual, or redistribution questions. Keep the banner private while the
project-wide rights gate remains open.

## `static/favicon.svg`

- Created: 2026-08-08
- Method: newly authored code-native SVG markup during the final browser
  hardening pass, after an independent check found a missing favicon request.
- Inputs: the product concepts of a lens and audio levels, expressed as simple
  geometric paths and rounded bars.
- External assets: none embedded, linked, traced, or downloaded.
- Application-artwork reuse: no pre-existing inline SVG path was copied or used as
  a geometry source.

The favicon remains within the same private rights-review boundary as the rest of
the repository and does not resolve the provenance of older application artwork.

## Screenshots

`screenshots/app-desktop.jpg` and `screenshots/app-mobile.jpg` were captured from
the current loopback build on 2026-08-08 with a forced placeholder API key and no
meeting content. No third-party image or fabricated report state was used. The
[capture record](screenshots/README.md) documents viewport, state, privacy, and
validation details.

## Existing application inline SVGs

The inline SVGs in `templates/index.html` predate this documentation package from
the perspective of the current review. Their author, source files, generation
method, and license are not established here. They remain open items in
[the rights review](../RIGHTS_REVIEW.md).
