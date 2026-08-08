# Private demo script

Privately maintained by AIONEX during rights review.

**Audience:** authorized engineering or rights reviewers only

**Length:** about 5 minutes

**Distribution:** private; do not record or publish without separate clearance

## Before the demo

- Confirm every attendee is authorized to see the build.
- Use an obviously synthetic, non-identifying audio sample created for testing and
  cleared for this demo. Do not use a customer or real meeting recording.
- Confirm the API account owner has authorized cost and provider processing, or
  run only the readiness/interface portion and say that no model request will be
  made.
- Clear old exports and notifications from the desktop.
- Start on loopback, verify `/api/health`, and confirm the screen contains no key,
  username, local path, account details, or unrelated browser content.
- If a screenshot/browser harness is unavailable, do not substitute a fabricated
  image. Demonstrate live to the authorized reviewer or defer the visual evidence.

## 0:00–0:35 — frame the product honestly

Show the hero and say:

> Meeting Lens AI is a private local workflow for turning an authorized recording
> into a time-coded transcript and a structured meeting brief. The local server
> sends audio, hints, and analysis inputs to OpenAI, so this is not offline and API
> use may cost money. Every generated conclusion requires review.

Point out the private-rights-review label and server-side credential boundary.

## 0:35–1:20 — operator control

Switch between **Upload file** and **Record live**. Highlight:

- the consent/provider/cost notice;
- service readiness and active model/limit information;
- silence auto-stop being off by default; and
- the recording preview that separates capture from paid analysis.

Do not request microphone access unless the demo plan explicitly includes it.

## 1:20–2:05 — submit a cleared synthetic sample

Choose the sample and mention that vocabulary hints are optional transcription
guidance sent to the provider. Review the preview, then choose **Transcribe and
analyze**.

While progress is visible, explain that the server validates size, signature, and
duration, bounds accepted work, creates a timestamped transcription, requests a
schema-validated report, and can run an additional evidence-review pass. Mention
that **Stop waiting** does not cancel already-running server/provider work.

If the demo is no-cost/offline, stop before Analyze and state why. Never imply a
fixture or prerecorded result was produced live.

## 2:05–3:35 — review the output

When a genuine result completes, walk through:

1. source statistics and the one-line summary;
2. evidence quality and the score disclaimer;
3. one decision or commitment and its timestamp/evidence;
4. one action with owner/deadline uncertainty preserved;
5. risks, questions, gaps, and analytically inferred opportunities; and
6. analysis-review metadata, if exposed in the result.

Correct any model error in narration. Say "the model extracted" rather than "the
meeting proved." Do not evaluate an individual's performance from the scorecard.

## 3:35–4:20 — transcript verification

Open **Full transcript**, search for a key term, and compare the time-coded segment
with the report evidence. Explain that there is no speaker diarization, so first-
person language cannot establish a person's identity.

## 4:20–4:45 — exports and persistence

Show the available Markdown, JSON, and TXT downloads without opening a file that
could reveal a local path. Explain that downloads persist outside server cleanup
and must be secured or deleted by the operator.

## 4:45–5:00 — close with limitations

> This build is single-user, loopback-only, unauthenticated, and not production
> ready. Model output can be wrong. Rights and inline SVG provenance are still
> under review, so redistribution and public launch are not permitted.

## Failure branch

If the provider or analysis step fails, use the sanitized error as the demo. Show
that a completed transcript can remain available after an analysis failure, avoid
repeated paid retries, and do not hide the failure or replace it with staged output.

## Recording checklist

No public demo recording is authorized by this script. If rights clearance later
permits one, prepare a separate shot list, obtain consent for all visible/audio
material, capture the health and privacy boundaries, label synthetic data, avoid
speed-altered claims, add captions, redact local/account details, and review every
frame before publication.
