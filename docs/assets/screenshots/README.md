# Screenshot capture record

Privately maintained by AIONEX during rights review.

These captures are current private-review evidence, not staged product output.

| File | Viewport image | State |
| --- | ---: | --- |
| `app-desktop.jpg` | 1265 × 712 | Desktop landing workspace |
| `app-mobile.jpg` | 360 × 780 | Narrow mobile landing workspace |

## Capture details

- Date: 2026-08-08
- Browser: Codex in-app browser
- Source: loopback server at `127.0.0.1`
- Credential state: forced placeholder; `/api/health` reported
  `api_key_configured: false` and `ready: false`
- Content state: empty workspace; no audio, transcript, report, account data,
  username, local path, credential, notification, or personal data displayed
- Mobile layout check: requested 375 × 812 browser viewport; rendered capture was
  360 × 780 after browser chrome/scrollbar allocation, with document
  `scrollWidth` equal to `clientWidth`
- Landscape check: requested 812 × 375 viewport; document `scrollWidth` equaled
  `clientWidth`, and no horizontal overflow was detected
- External/provider requests: none

The desktop and mobile images were captured after the privacy/retention, loopback,
duration-preflight, idempotency, and primary accessibility changes were loaded. A
later favicon fix and 44-pixel vocabulary-input refinement do not alter the shown
first viewport. No completed-result screenshot is included because producing one
would require a synthetic mocked UI state or an explicitly authorized paid
provider request; this review did neither.

Before reusing or replacing these images, re-check the private rights gate in
[`docs/RIGHTS_REVIEW.md`](../../RIGHTS_REVIEW.md) and confirm that the capture
contains no sensitive workspace or meeting data.
