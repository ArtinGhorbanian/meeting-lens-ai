# User flows

Privately maintained by AIONEX during rights review.

These flows describe the private local build. They assume the operator has lawful
permission to process the recording, understands that OpenAI receives the data,
and accepts potential API cost. Generated output always requires human review.

## Preflight

1. The operator starts the Flask process on a loopback address.
2. The browser loads the workspace and requests `/api/health`.
3. The interface reports whether a real server-side API key is configured, which
   models are selected, the upload/duration limits, and whether FFmpeg/FFprobe are
   available.
4. Analyze controls remain unavailable until the service is ready.

If configuration is invalid or the key is missing, the operator fixes the local
environment and chooses **Check again**. The browser never asks for the key.

## Upload a meeting

```mermaid
flowchart TD
    choose["Choose or drop an authorized audio/video file"]
    preview["Review name, size, duration if available, and vocabulary hints"]
    consent["Confirm permission, provider processing, cost, and retention context"]
    analyze["Choose Transcribe and analyze"]
    validate["Server validates request, capacity, bytes, signature, and duration"]
    process["Transcribe, structure, and optionally evidence-review"]
    review["Review report and timestamped transcript"]
    export["Optionally download Markdown, JSON, or TXT"]

    choose --> preview --> consent --> analyze --> validate
    validate -->|"accepted"| process --> review --> export
    validate -->|"rejected"| choose
```

The client bounds the upload request. The server may reject a missing/empty file,
unsupported suffix, mismatched signature, excessive size/duration, unavailable
temporary storage, a full queue, or missing large-file tools before model work.

## Record and review locally

1. The operator switches to **Record live** and reads the consent reminder.
2. **Start recording** requests microphone permission and begins capture only after
   the start guard succeeds.
3. The operator stops manually. Silence auto-stop is off by default; an operator
   may opt into 15, 30, or 60 seconds of silence.
4. Stopping produces a local audio preview. Nothing is submitted automatically.
5. The operator listens, then either discards the recording or explicitly chooses
   **Analyze recording**.

The browser caps a recording at 30 minutes. That client cap is separate from the
server's configured maximum audio duration.

## Processing and waiting

After a `202` response, the client polls the opaque job URL with bounded request
timeouts, backoff, and a 20-minute overall monitoring deadline. The UI shows upload,
transcription, analysis, and completion stages while locking controls that could
replace the active source.

**Stop waiting** aborts browser monitoring and explains that server/provider work
was not canceled. The operator can later restart a new job; this build does not
offer recovery by job ID in the interface.

## Successful report review

The report opens on an executive view with source statistics, one-line summary,
meeting type/outcome, evidence quality, model-estimated scorecard, evidence-backed
moments, key points, quotes, decisions, commitments, actions, dates, follow-up,
disagreements, opportunities, questions, risks, gaps, agenda, entities, and an
editable follow-up email draft.

The full-transcript tab supports search, time-coded segments, copy, and text
download. Operators should compare high-impact claims with the transcript and
original recording. Scores describe model-estimated meeting structure, not people
or performance.

## Partial failure

If transcription succeeds but structured analysis fails, the terminal job may
contain the recovered transcript. The interface labels the structured report as
incomplete, shows the sanitized error, and directs the operator to review or export
the transcript rather than presenting a full analysis as successful.

Provider authentication, quota, timeout, connection, and bad-request failures are
separated so the operator can decide whether a retry is appropriate. Repeated
retries can incur cost.

## CLI flow

1. The operator runs `python main.py <authorized-audio-path> --output <directory>`.
2. The CLI validates and processes through the same transcription and analysis
   functions as the web worker.
3. It writes `transcript.txt`, `summary.md`, and `result.json` to the requested
   directory.
4. The operator secures or deletes those persistent exports independently.

The CLI does not add authentication or make processing offline.

## Abandonment and cleanup

Closing the browser does not cancel active server work. A future callback attempts
to delete the uploaded temporary file when processing ends and releases admission.
Known stale artifacts are age-pruned after the configured TTL on a later health
check, submission, or restart. Completed/failed in-memory jobs are age/count-pruned;
process exit discards memory. Downloads and any provider copies are outside that
cleanup boundary.
