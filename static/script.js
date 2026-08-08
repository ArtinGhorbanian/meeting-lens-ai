"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const maxUploadMb = Number($("meta[name='app-max-upload']")?.content || 200);
const maxUploadBytes = maxUploadMb * 1024 * 1024;
const allowedExtensions = new Set(["mp3", "mp4", "mpeg", "mpga", "m4a", "wav", "webm"]);
const stageOrder = ["upload", "transcription", "analysis", "completed"];
const MIN_SPEECH_MS = 180;
const NO_SPEECH_TIMEOUT_MS = 15_000;
const MAX_RECORDING_MS = 30 * 60 * 1000;
const UPLOAD_TIMEOUT_MS = 60_000;
const POLL_REQUEST_TIMEOUT_MS = 15_000;
const JOB_MONITOR_TIMEOUT_MS = 20 * 60 * 1000;
const POLL_INITIAL_DELAY_MS = 1_000;
const POLL_MAX_DELAY_MS = 5_000;
const TRANSCRIPT_SEARCH_DELAY_MS = 140;
const DIRECT_API_LIMIT_BYTES = 24 * 1024 * 1024;

const state = {
    selectedFile: null,
    source: "upload",
    audioObjectUrl: null,
    activeJobId: null,
    isProcessing: false,
    pollTimer: null,
    processingTimer: null,
    processingStartedAt: 0,
    jobMonitoringStartedAt: 0,
    uploadController: null,
    pollController: null,
    pollFailureCount: 0,
    stoppedWaiting: false,
    uploadAttempt: null,
    result: null,
    lastProcessingStage: "upload",
    completedActions: new Set(),
    currentActions: [],
    actionFilter: "all",
    serviceReady: false,
    healthChecking: true,
    ffmpegAvailable: null,
    ffprobeAvailable: null,
    analysisReviewEnabled: false,
    recordingStartPending: false,
    transcriptSearchTimer: null,
    transcriptSegmentNodes: [],
    transcriptSegmentTimes: [],
    activeTranscriptIndex: -1,
    lastWaveformFrameAt: 0,

    stream: null,
    mediaRecorder: null,
    recorderMimeType: "",
    recordedChunks: [],
    audioContext: null,
    analyser: null,
    analyserData: null,
    animationFrame: null,
    vadTimer: null,
    lastRms: 0,
    waveformObserver: null,
    waveformDpr: 1,
    recordingTimer: null,
    maxRecordingTimer: null,
    recordingStartedAt: 0,
    recordingStopping: false,
    shouldKeepRecording: false,
    stopReason: "",
    speechDetected: false,
    speechCandidateAt: null,
    lastVoiceAt: null,
    silenceStartedAt: null,
    noiseSamples: [],
    noiseFloor: 0.008,
    calibrationEndsAt: 0,
};

const elements = {
    healthPill: $("#health-pill"),
    healthText: $("#health-text"),
    transcriptionModel: $("#transcription-model"),
    analysisModel: $("#analysis-model"),

    inputCard: $(".input-card"),
    inputTabs: $$(".input-tab"),
    meetingContext: $("#meeting-context"),
    contextCount: $("#context-count"),
    inputStatus: $("#input-status"),
    inputStatusTitle: $("#input-status-title"),
    inputStatusMessage: $("#input-status-message"),
    retryHealth: $("#retry-health"),
    uploadPanel: $("#upload-panel"),
    recordPanel: $("#record-panel"),
    audioFile: $("#audio-file"),
    dropzone: $("#dropzone"),
    filePreview: $("#file-preview"),
    fileName: $("#file-name"),
    fileSize: $("#file-size"),
    fileDuration: $("#file-duration"),
    uploadAudioPreview: $("#upload-audio-preview"),
    removeFile: $("#remove-file"),
    analyzeUpload: $("#analyze-upload"),

    recorderStage: $("#recorder-stage"),
    recordingState: $("#recording-state"),
    recordingStateText: $("#recording-state-text"),
    recordingTimerDisplay: $("#recording-timer"),
    waveform: $("#waveform"),
    wavePlaceholder: $("#wave-placeholder"),
    silenceMeter: $("#silence-meter"),
    silenceCountdown: $("#silence-countdown"),
    silenceMeterFill: $("#silence-meter-fill"),
    startRecording: $("#start-recording"),
    stopRecording: $("#stop-recording"),
    cancelRecording: $("#cancel-recording"),
    silenceDuration: $("#silence-duration"),
    recordingPreview: $("#recording-preview"),
    recordingPreviewName: $("#recording-preview-name"),
    recordingPreviewSize: $("#recording-preview-size"),
    recordingAudioPreview: $("#recording-audio-preview"),
    discardRecording: $("#discard-recording"),
    analyzeRecording: $("#analyze-recording"),

    processingPanel: $("#processing-panel"),
    processingTitle: $("#processing-title"),
    processingMessage: $("#processing-message"),
    progressPercent: $("#progress-percent"),
    progressFill: $("#progress-fill"),
    progressTrack: $(".progress-track"),
    processSteps: $$(".process-steps li"),
    processingTimerDisplay: $("#processing-timer"),
    stopWaiting: $("#stop-waiting"),

    emptyResults: $("#empty-results"),
    results: $("#results"),
    resultTitle: $("#result-title"),
    resultFilename: $("#result-filename"),
    resultDuration: $("#result-duration"),
    resultProcessingTime: $("#result-processing-time"),
    resultAudio: $("#result-audio"),
    copyReport: $("#copy-report"),
    printReport: $("#print-report"),
    downloadReport: $("#download-report"),
    downloadJson: $("#download-json"),
    newAnalysis: $("#new-analysis"),

    statWords: $("#stat-words"),
    statDecisions: $("#stat-decisions"),
    statActions: $("#stat-actions"),
    statDeadlines: $("#stat-deadlines"),
    statCommitments: $("#stat-commitments"),
    statFollowups: $("#stat-followups"),
    resultTabs: $$(".result-tab"),
    reportPanel: $("#report-panel"),
    transcriptPanel: $("#transcript-panel"),

    executiveSummary: $("#executive-summary"),
    copySummary: $("#copy-summary"),
    topicList: $("#topic-list"),
    analysisLanguage: $("#analysis-language"),
    analysisSentiment: $("#analysis-sentiment"),
    oneLineSummary: $("#one-line-summary"),
    meetingType: $("#meeting-type"),
    outcomeStatus: $("#outcome-status"),
    evidenceQuality: $("#evidence-quality"),
    evidenceQualityReason: $("#evidence-quality-reason"),
    reviewStatus: $("#review-status"),
    overallScoreVisual: $("#overall-score-visual"),
    overallScore: $("#overall-score"),
    overallScoreRing: $("#overall-score-ring"),
    managementBrief: $("#management-brief"),
    scorecardMetrics: $("#scorecard-metrics"),
    scorecardNote: $("#scorecard-note"),
    importantSections: $("#important-sections"),
    keyPoints: $("#key-points"),
    quoteHighlights: $("#quote-highlights"),
    quotesCounter: $("#quotes-counter"),
    decisionsList: $("#decisions-list"),
    commitmentsList: $("#commitments-list"),
    actionsCounter: $("#actions-counter"),
    actionProgress: $("#action-progress"),
    actionProgressLabel: $("#action-progress-label"),
    actionFilters: $$("[data-action-filter]"),
    actionsTableBody: $("#actions-table-body"),
    actionCards: $("#action-cards"),
    deadlinesList: $("#deadlines-list"),
    questionsList: $("#questions-list"),
    risksList: $("#risks-list"),
    disagreementsList: $("#disagreements-list"),
    opportunitiesList: $("#opportunities-list"),
    followUpPlan: $("#follow-up-plan"),
    informationGaps: $("#information-gaps"),
    nextMeetingAgenda: $("#next-meeting-agenda"),
    entitiesList: $("#entities-list"),
    followupEmailSubject: $("#followup-email-subject"),
    followupEmailBody: $("#followup-email-body"),
    copyFollowupEmail: $("#copy-followup-email"),

    transcriptSearch: $("#transcript-search"),
    clearTranscriptSearch: $("#clear-transcript-search"),
    transcriptResultsNote: $("#transcript-results-note"),
    transcriptList: $("#transcript-list"),
    copyTranscript: $("#copy-transcript"),
    downloadTranscript: $("#download-transcript"),
    toastRegion: $("#toast-region"),
};

document.addEventListener("DOMContentLoaded", initialize);

function initialize() {
    bindInputTabs();
    bindResultTabs();
    bindUploadControls();
    bindRecorderControls();
    bindResultControls();
    bindContextField();
    elements.retryHealth.addEventListener("click", checkHealth);
    elements.stopWaiting.addEventListener("click", stopWaitingForJob);
    checkHealth();
    initializeWaveformCanvas();
    drawIdleWaveform();

    window.addEventListener("pagehide", () => {
        if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
            state.shouldKeepRecording = false;
            try {
                state.mediaRecorder.stop();
            } catch (_error) {
                // The page is closing; resource cleanup below is still required.
            }
        }
        cleanupMicrophone();
        clearTimeout(state.pollTimer);
        clearTimeout(state.transcriptSearchTimer);
        state.uploadController?.abort("page-hidden");
        state.pollController?.abort("page-hidden");
        clearInterval(state.processingTimer);
        state.waveformObserver?.disconnect();
        revokeAudioUrl();
    });
}

function bindInputTabs() {
    elements.inputTabs.forEach((tab, index) => {
        tab.addEventListener("click", () => switchInputMode(tab.dataset.mode));
        tab.addEventListener("keydown", (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            const targetIndex = event.key === "Home"
                ? 0
                : event.key === "End"
                    ? elements.inputTabs.length - 1
                    : (index + direction + elements.inputTabs.length) % elements.inputTabs.length;
            const next = elements.inputTabs[targetIndex];
            switchInputMode(next.dataset.mode);
            next.focus();
        });
    });
}

function switchInputMode(mode) {
    if (state.isProcessing || (state.mediaRecorder && state.mediaRecorder.state === "recording")) {
        showToast("Finish the current task first", "You cannot switch input methods while processing or recording.", "error");
        return;
    }
    const isUpload = mode === "upload";
    elements.uploadPanel.hidden = !isUpload;
    elements.recordPanel.hidden = isUpload;
    elements.inputTabs.forEach((tab) => {
        const active = tab.dataset.mode === mode;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
    });
}

function bindResultTabs() {
    elements.resultTabs.forEach((tab, index) => {
        tab.addEventListener("click", () => switchResultTab(tab.dataset.resultTab));
        tab.addEventListener("keydown", (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            const targetIndex = event.key === "Home"
                ? 0
                : event.key === "End"
                    ? elements.resultTabs.length - 1
                    : (index + direction + elements.resultTabs.length) % elements.resultTabs.length;
            const next = elements.resultTabs[targetIndex];
            switchResultTab(next.dataset.resultTab);
            next.focus();
        });
    });
}

function switchResultTab(name) {
    const report = name === "report";
    elements.reportPanel.hidden = !report;
    elements.transcriptPanel.hidden = report;
    elements.resultTabs.forEach((tab) => {
        const active = tab.dataset.resultTab === name;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
    });
}

function bindUploadControls() {
    elements.audioFile.addEventListener("change", () => {
        if (state.isProcessing) {
            elements.audioFile.value = "";
            return;
        }
        const [file] = elements.audioFile.files || [];
        if (file) selectFile(file, "upload");
    });

    ["dragenter", "dragover"].forEach((eventName) => {
        elements.dropzone.addEventListener(eventName, (event) => {
            event.preventDefault();
            if (!state.isProcessing) elements.dropzone.classList.add("is-dragging");
        });
    });

    ["dragleave", "drop"].forEach((eventName) => {
        elements.dropzone.addEventListener(eventName, (event) => {
            event.preventDefault();
            elements.dropzone.classList.remove("is-dragging");
        });
    });

    elements.dropzone.addEventListener("drop", (event) => {
        if (state.isProcessing) return;
        const [file] = event.dataTransfer?.files || [];
        if (file) selectFile(file, "upload");
    });

    elements.dropzone.addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === " ") && !state.isProcessing) {
            event.preventDefault();
            elements.audioFile.click();
        }
    });

    elements.removeFile.addEventListener("click", clearSelectedFile);
    elements.analyzeUpload.addEventListener("click", () => {
        if (state.selectedFile) submitAudio(state.selectedFile, state.source);
    });
}

function bindContextField() {
    const updateCount = () => {
        elements.contextCount.textContent = `${elements.meetingContext.value.length} / 500`;
    };
    elements.meetingContext.addEventListener("input", updateCount);
    updateCount();
}

function getExtension(filename) {
    const parts = String(filename || "").toLowerCase().split(".");
    return parts.length > 1 ? parts.pop() : "";
}

function createIdempotencyKey() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function validateFile(file) {
    if (!(file instanceof File) && !(file instanceof Blob)) {
        return "The selected file is not valid.";
    }
    if (file.size <= 0) return "The selected file is empty.";
    if (file.size > maxUploadBytes) return `The file must be no larger than ${maxUploadMb} MB.`;
    const extension = getExtension(file.name);
    if (!allowedExtensions.has(extension)) {
        return "Unsupported format. Choose an MP3, MP4, MPEG, MPGA, M4A, WAV, or WEBM file.";
    }
    if (state.ffprobeAvailable === false && extension !== "wav") {
        return "FFprobe is unavailable on the local server. Install it for compressed audio or video, or choose a WAV file.";
    }
    if (state.ffmpegAvailable === false && file.size > DIRECT_API_LIMIT_BYTES) {
        return "FFmpeg is unavailable on the local server. Choose a file no larger than 24 MB or install FFmpeg.";
    }
    return "";
}

function selectFile(file, source = "upload") {
    if (state.isProcessing) {
        showToast("Processing in progress", "Wait for the current job or choose Stop waiting before changing the source.", "error");
        return false;
    }
    const validationError = validateFile(file);
    if (validationError) {
        showToast("File cannot be used", validationError, "error");
        elements.audioFile.value = "";
        return false;
    }

    if (state.result) clearDisplayedResult();
    revokeAudioUrl();
    state.selectedFile = file;
    state.source = source;
    state.audioObjectUrl = URL.createObjectURL(file);

    elements.fileName.textContent = file.name || "recording.webm";
    elements.fileSize.textContent = formatBytes(file.size);
    elements.fileDuration.textContent = "Reading duration";
    elements.filePreview.hidden = false;
    elements.dropzone.hidden = true;

    elements.uploadAudioPreview.src = state.audioObjectUrl;
    elements.uploadAudioPreview.hidden = false;
    if (source === "recording") {
        elements.recordingPreviewName.textContent = file.name || "Live recording";
        elements.recordingPreviewSize.textContent = formatBytes(file.size);
        elements.recordingAudioPreview.src = state.audioObjectUrl;
        elements.recordingPreview.hidden = false;
    } else {
        hideRecordingPreview();
    }
    elements.uploadAudioPreview.onloadedmetadata = () => {
        const duration = elements.uploadAudioPreview.duration;
        elements.fileDuration.textContent = Number.isFinite(duration)
            ? formatDuration(duration)
            : "Duration unavailable";
    };
    elements.uploadAudioPreview.onerror = () => {
        elements.fileDuration.textContent = "Preview unavailable in this browser";
        elements.uploadAudioPreview.hidden = true;
    };
    updateInputAvailability();
    return true;
}

function clearSelectedFile() {
    if (state.isProcessing) return;
    if (state.result) clearDisplayedResult();
    revokeAudioUrl();
    state.selectedFile = null;
    state.source = "upload";
    elements.audioFile.value = "";
    elements.uploadAudioPreview.removeAttribute("src");
    elements.uploadAudioPreview.load();
    elements.filePreview.hidden = true;
    elements.dropzone.hidden = false;
    hideRecordingPreview();
    updateInputAvailability();
}

function hideRecordingPreview() {
    elements.recordingAudioPreview.pause();
    elements.recordingAudioPreview.removeAttribute("src");
    elements.recordingAudioPreview.load();
    elements.recordingPreview.hidden = true;
    elements.recordingPreviewName.textContent = "Live recording";
    elements.recordingPreviewSize.textContent = "—";
}

function revokeAudioUrl() {
    if (state.audioObjectUrl) {
        URL.revokeObjectURL(state.audioObjectUrl);
        state.audioObjectUrl = null;
    }
}

function bindRecorderControls() {
    elements.startRecording.addEventListener("click", startRecording);
    elements.stopRecording.addEventListener("click", () => stopRecording(true, "manual"));
    elements.cancelRecording.addEventListener("click", () => stopRecording(false, "cancel"));
    elements.discardRecording.addEventListener("click", () => {
        if (state.isProcessing || state.source !== "recording") return;
        clearSelectedFile();
        setRecordingStatus("Ready to record");
        showToast("Recording discarded", "The local recording preview was removed and nothing was submitted.", "info");
        elements.startRecording.focus();
    });
    elements.analyzeRecording.addEventListener("click", () => {
        if (state.selectedFile && state.source === "recording") submitAudio(state.selectedFile, "recording");
    });
}

function chooseRecorderMimeType() {
    const candidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4;codecs=mp4a.40.2",
        "audio/mp4",
    ];
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
        return "";
    }
    return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || "";
}

async function startRecording() {
    if (state.isProcessing || state.recordingStartPending || state.mediaRecorder?.state === "recording") return;
    if (!state.serviceReady) {
        showToast("Service is not ready", "Resolve the setup status before recording audio for analysis.", "error");
        elements.retryHealth.focus();
        return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
        showToast("Microphone unavailable", "This browser or connection cannot record audio. Open the app on localhost in Chrome, Edge, or Firefox.", "error");
        return;
    }
    if (typeof MediaRecorder === "undefined" || typeof AudioContext === "undefined" && typeof webkitAudioContext === "undefined") {
        showToast("Recording is not supported", "MediaRecorder or the Web Audio API is unavailable in this browser.", "error");
        return;
    }

    state.recordingStartPending = true;
    elements.recorderStage.classList.add("is-starting");
    setRecordingStatus("Requesting microphone permission");
    updateInputAvailability();

    try {
        state.stream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                channelCount: 1,
            },
            video: false,
        });

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        state.audioContext = new AudioContextClass();
        if (state.audioContext.state === "suspended") await state.audioContext.resume();

        const sourceNode = state.audioContext.createMediaStreamSource(state.stream);
        state.analyser = state.audioContext.createAnalyser();
        state.analyser.fftSize = 2048;
        state.analyser.smoothingTimeConstant = 0.62;
        sourceNode.connect(state.analyser);
        state.analyserData = new Float32Array(state.analyser.fftSize);

        const preferredMime = chooseRecorderMimeType();
        state.mediaRecorder = preferredMime
            ? new MediaRecorder(state.stream, { mimeType: preferredMime, audioBitsPerSecond: 128000 })
            : new MediaRecorder(state.stream);
        state.recorderMimeType = state.mediaRecorder.mimeType || preferredMime || "audio/webm";
        state.recordedChunks = [];
        state.recordingStopping = false;
        state.shouldKeepRecording = false;
        state.stopReason = "";
        state.speechDetected = false;
        state.speechCandidateAt = null;
        state.lastVoiceAt = null;
        state.silenceStartedAt = null;
        state.noiseSamples = [];
        state.noiseFloor = 0.008;
        state.lastRms = 0;
        state.lastWaveformFrameAt = 0;
        state.recordingStartedAt = performance.now();
        state.calibrationEndsAt = state.recordingStartedAt + 900;

        state.mediaRecorder.addEventListener("dataavailable", (event) => {
            if (event.data && event.data.size > 0) state.recordedChunks.push(event.data);
        });
        state.mediaRecorder.addEventListener("error", (event) => {
            showToast("Recording error", event.error?.message || "The browser could not continue recording.", "error");
            stopRecording(false, "error");
        });
        state.mediaRecorder.addEventListener("stop", handleRecordingStopped, { once: true });
        if (state.selectedFile) clearSelectedFile();
        state.mediaRecorder.start(250);

        elements.recorderStage.classList.add("is-recording");
        elements.wavePlaceholder.hidden = true;
        elements.startRecording.hidden = true;
        elements.stopRecording.hidden = false;
        elements.cancelRecording.hidden = false;
        elements.silenceDuration.disabled = true;
        setRecordingStatus("Calibrating background noise");
        updateRecordingTimer();
        state.recordingTimer = setInterval(updateRecordingTimer, 250);
        state.maxRecordingTimer = setTimeout(
            () => stopRecording(true, "maximum-duration"),
            MAX_RECORDING_MS,
        );
        monitorVoiceActivity();
        state.vadTimer = setInterval(monitorVoiceActivity, 80);
        drawLiveWaveform();
    } catch (error) {
        cleanupMicrophone();
        resetRecorderUi();
        const message = microphoneErrorMessage(error);
        showToast("Could not access the microphone", message, "error");
    } finally {
        state.recordingStartPending = false;
        elements.recorderStage.classList.remove("is-starting");
        updateInputAvailability();
    }
}

function microphoneErrorMessage(error) {
    const name = error?.name || "";
    if (name === "NotAllowedError" || name === "SecurityError") {
        return "Microphone permission was denied. Allow microphone access for localhost in your browser settings.";
    }
    if (name === "NotFoundError") return "No microphone was found on this device.";
    if (name === "NotReadableError" || name === "AbortError") return "The microphone is in use by another app or cannot be read.";
    return "Could not connect to the microphone. Check your audio and browser settings.";
}

function readRmsLevel() {
    if (!state.analyser || !state.analyserData) return 0;
    if (typeof state.analyser.getFloatTimeDomainData === "function") {
        state.analyser.getFloatTimeDomainData(state.analyserData);
    } else {
        const bytes = new Uint8Array(state.analyser.fftSize);
        state.analyser.getByteTimeDomainData(bytes);
        for (let index = 0; index < bytes.length; index += 1) {
            state.analyserData[index] = (bytes[index] - 128) / 128;
        }
    }
    let sumSquares = 0;
    for (const sample of state.analyserData) sumSquares += sample * sample;
    return Math.sqrt(sumSquares / state.analyserData.length);
}

function monitorVoiceActivity() {
    if (!state.mediaRecorder || state.mediaRecorder.state !== "recording") return;

    const now = performance.now();
    const rms = readRmsLevel();
    state.lastRms = rms;

    if (now < state.calibrationEndsAt) {
        state.noiseSamples.push(rms);
        if (rms >= 0.018) {
            if (state.speechCandidateAt === null) state.speechCandidateAt = now;
            if (now - state.speechCandidateAt >= MIN_SPEECH_MS) {
                state.speechDetected = true;
                state.lastVoiceAt = now;
                setRecordingStatus("Speech detected from the start");
            }
        } else {
            state.speechCandidateAt = null;
            setRecordingStatus("Calibrating background noise");
        }
        return;
    }

    if (state.noiseSamples.length) {
        const sorted = [...state.noiseSamples].sort((a, b) => a - b);
        const quietIndex = Math.floor(sorted.length * 0.35);
        const calibratedFloor = sorted[quietIndex] || 0.008;
        state.noiseFloor = state.speechDetected
            ? Math.min(calibratedFloor, 0.008)
            : calibratedFloor;
        state.noiseSamples.length = 0;
    }

    const speechThreshold = Math.max(0.012, Math.min(0.055, state.noiseFloor * 2.7));
    const releaseThreshold = speechThreshold * 0.72;
    const definitelyVoiced = rms >= speechThreshold;
    const possiblyVoiced = rms >= releaseThreshold;

    if (definitelyVoiced) {
        if (state.speechCandidateAt === null) state.speechCandidateAt = now;
        if (now - state.speechCandidateAt >= MIN_SPEECH_MS) {
            state.speechDetected = true;
            state.lastVoiceAt = now;
            state.silenceStartedAt = null;
            hideSilenceMeter();
            setRecordingStatus("Receiving speech");
        }
    } else {
        state.speechCandidateAt = null;
        if (state.speechDetected && possiblyVoiced) {
            state.lastVoiceAt = now;
            state.silenceStartedAt = null;
            hideSilenceMeter();
            setRecordingStatus("Listening");
        } else if (state.speechDetected && state.lastVoiceAt !== null) {
            const silenceMs = now - state.lastVoiceAt;
            const silenceSeconds = Number(elements.silenceDuration.value);
            if (silenceSeconds > 0) {
                const silenceLimitMs = silenceSeconds * 1000;
                if (state.silenceStartedAt === null) state.silenceStartedAt = now;
                updateSilenceMeter(silenceMs, silenceLimitMs);
                setRecordingStatus("Silence detected; auto-stop countdown active");
                if (silenceMs >= silenceLimitMs) {
                    stopRecording(true, "silence");
                    return;
                }
            } else {
                hideSilenceMeter();
                setRecordingStatus("Listening — auto-stop is off");
            }
        } else {
            setRecordingStatus("Waiting for speech");
        }
    }

    const configuredSilenceMs = Number(elements.silenceDuration.value) * 1000;
    if (
        configuredSilenceMs > 0
        && !state.speechDetected
        && now - state.recordingStartedAt >= Math.max(NO_SPEECH_TIMEOUT_MS, configuredSilenceMs)
    ) {
        stopRecording(false, "no-speech");
        return;
    }

}

function drawLiveWaveform(timestamp = performance.now()) {
    if (!state.mediaRecorder || state.mediaRecorder.state !== "recording") return;
    if (timestamp - state.lastWaveformFrameAt >= 32) {
        drawWaveform(state.analyserData, state.lastRms);
        state.lastWaveformFrameAt = timestamp;
    }
    state.animationFrame = requestAnimationFrame(drawLiveWaveform);
}

function setRecordingStatus(text) {
    if (elements.recordingStateText.textContent === text) return;
    elements.recordingStateText.textContent = text;
}

function updateSilenceMeter(elapsedMs, limitMs) {
    const ratio = Math.max(0, Math.min(1, elapsedMs / limitMs));
    const remaining = Math.max(0, (limitMs - elapsedMs) / 1000);
    elements.silenceMeter.hidden = false;
    elements.silenceMeterFill.style.width = `${ratio * 100}%`;
    elements.silenceCountdown.textContent = `${remaining.toFixed(1)}s`;
    elements.silenceMeter.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    elements.silenceMeter.setAttribute("aria-valuetext", `${remaining.toFixed(1)} seconds until recording stops`);
}

function hideSilenceMeter() {
    elements.silenceMeter.hidden = true;
    elements.silenceMeterFill.style.width = "0%";
    elements.silenceCountdown.textContent = "—";
    elements.silenceMeter.setAttribute("aria-valuenow", "0");
    elements.silenceMeter.removeAttribute("aria-valuetext");
}

function updateRecordingTimer() {
    const elapsed = Math.max(0, (performance.now() - state.recordingStartedAt) / 1000);
    elements.recordingTimerDisplay.textContent = formatClock(elapsed, false);
    elements.recordingTimerDisplay.dateTime = `PT${Math.floor(elapsed)}S`;
}

function stopRecording(shouldKeep, reason) {
    const recorder = state.mediaRecorder;
    if (!recorder || recorder.state === "inactive" || state.recordingStopping) return;
    state.recordingStopping = true;
    state.shouldKeepRecording = shouldKeep;
    state.stopReason = reason;
    setRecordingStatus(reason === "silence" ? "End of speech detected" : "Stopping recording");

    try {
        recorder.requestData();
    } catch (_error) {
        // Some implementations do not allow requestData immediately before stop.
    }
    try {
        recorder.stop();
    } finally {
        state.stream?.getTracks().forEach((track) => track.stop());
    }
}

async function handleRecordingStopped() {
    const shouldKeep = state.shouldKeepRecording;
    const stopReason = state.stopReason;
    const mimeType = state.mediaRecorder?.mimeType || state.recorderMimeType || "audio/webm";
    const chunks = [...state.recordedChunks];
    await cleanupMicrophone();
    resetRecorderUi();

    if (!shouldKeep) {
        if (stopReason === "no-speech") {
            showToast("No speech detected", "No clear speech was detected in the first 15 seconds. Move closer to the microphone and try again.", "error");
        } else if (stopReason === "cancel") {
            showToast("Recording canceled", "The microphone was released and no file was sent.", "info");
        }
        return;
    }

    const blob = new Blob(chunks, { type: mimeType });
    if (blob.size < 512) {
        showToast("Recording is empty", "Not enough audio was captured. Please try again.", "error");
        return;
    }

    const extension = mimeType.includes("mp4") ? "m4a" : "webm";
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const file = new File([blob], `live-meeting-${stamp}.${extension}`, { type: mimeType });
    if (!selectFile(file, "recording")) return;

    showToast(
        "Recording ready for review",
        stopReason === "silence"
            ? "Your selected silence limit stopped capture. Listen to the preview, then choose Analyze recording."
            : stopReason === "maximum-duration"
                ? "The 30-minute capture limit was reached. Listen to the preview before choosing Analyze recording."
                : "The microphone is released. Listen to the preview before choosing Analyze recording.",
        "success",
    );
    requestAnimationFrame(() => elements.analyzeRecording.focus());
}

async function cleanupMicrophone() {
    if (state.animationFrame) cancelAnimationFrame(state.animationFrame);
    clearInterval(state.recordingTimer);
    clearInterval(state.vadTimer);
    clearTimeout(state.maxRecordingTimer);
    state.animationFrame = null;
    state.recordingTimer = null;
    state.vadTimer = null;
    state.maxRecordingTimer = null;

    if (state.stream) {
        state.stream.getTracks().forEach((track) => track.stop());
        state.stream = null;
    }
    if (state.audioContext) {
        try {
            if (state.audioContext.state !== "closed") await state.audioContext.close();
        } catch (_error) {
            // The device is already released; no action is needed.
        }
        state.audioContext = null;
    }
    state.analyser = null;
    state.analyserData = null;
}

function resetRecorderUi() {
    elements.recorderStage.classList.remove("is-recording");
    elements.startRecording.hidden = false;
    elements.stopRecording.hidden = true;
    elements.cancelRecording.hidden = true;
    elements.silenceDuration.disabled = false;
    elements.wavePlaceholder.hidden = false;
    elements.recordingTimerDisplay.textContent = "00:00";
    elements.recordingTimerDisplay.dateTime = "PT0S";
    setRecordingStatus("Ready to record");
    hideSilenceMeter();
    state.mediaRecorder = null;
    state.recordedChunks = [];
    state.recordingStopping = false;
    state.shouldKeepRecording = false;
    state.stopReason = "";
    drawIdleWaveform();
    updateInputAvailability();
}

function initializeWaveformCanvas() {
    syncWaveformCanvas();
    if (typeof ResizeObserver === "function" && elements.waveform) {
        state.waveformObserver = new ResizeObserver(() => {
            syncWaveformCanvas();
            if (!state.mediaRecorder || state.mediaRecorder.state !== "recording") drawIdleWaveform();
        });
        state.waveformObserver.observe(elements.waveform);
    }
}

function syncWaveformCanvas() {
    const canvas = elements.waveform;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const targetWidth = Math.round(rect.width * dpr);
    const targetHeight = Math.round(rect.height * dpr);
    state.waveformDpr = dpr;
    if (canvas.width !== targetWidth) canvas.width = targetWidth;
    if (canvas.height !== targetHeight) canvas.height = targetHeight;
}

function drawIdleWaveform() {
    const canvas = elements.waveform;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
}

function drawWaveform(samples, rms) {
    const canvas = elements.waveform;
    const context = canvas.getContext("2d");
    if (!context || !samples) return;
    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);

    const gradient = context.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "rgba(152, 105, 255, 0.35)");
    gradient.addColorStop(0.45, "rgba(241, 71, 112, 0.95)");
    gradient.addColorStop(1, "rgba(54, 212, 193, 0.42)");
    context.strokeStyle = gradient;
    context.lineWidth = Math.max(2, Math.min(5, 2 + rms * 25)) * state.waveformDpr;
    context.shadowColor = "rgba(241, 71, 112, 0.28)";
    context.shadowBlur = 9 * state.waveformDpr;
    context.beginPath();

    const stride = Math.max(1, Math.floor(samples.length / width));
    for (let x = 0; x < width; x += 1) {
        const index = Math.min(samples.length - 1, x * stride);
        const y = height / 2 + samples[index] * height * 0.42;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
    }
    context.stroke();

    context.shadowBlur = 0;
    context.strokeStyle = "rgba(255, 255, 255, 0.04)";
    context.lineWidth = state.waveformDpr;
    context.beginPath();
    context.moveTo(0, height / 2);
    context.lineTo(width, height / 2);
    context.stroke();
}

async function submitAudio(file, source) {
    if (state.isProcessing) return;
    if (!state.serviceReady) {
        showToast("Service is not ready", "Resolve the setup status before sending audio for processing.", "error");
        elements.retryHealth.focus();
        return;
    }
    const validationError = validateFile(file);
    if (validationError) {
        showToast("Upload failed", validationError, "error");
        return;
    }

    if (state.result) clearDisplayedResult();
    state.stoppedWaiting = false;
    beginProcessing();
    const formData = new FormData();
    formData.append("audio", file, file.name || "recording.webm");
    formData.append("source", source);
    const context = elements.meetingContext.value.trim().slice(0, 500);
    if (context) formData.append("context", context);
    const uploadFingerprint = JSON.stringify([
        source,
        file.name || "recording.webm",
        file.size,
        file.lastModified || 0,
        context,
    ]);
    if (state.uploadAttempt?.fingerprint !== uploadFingerprint) {
        state.uploadAttempt = {
            fingerprint: uploadFingerprint,
            key: createIdempotencyKey(),
        };
    }

    const controller = new AbortController();
    const uploadTimeout = setTimeout(() => controller.abort("upload-timeout"), UPLOAD_TIMEOUT_MS);
    state.uploadController = controller;

    try {
        updateProcessing({ stage: "upload", progress: 3, message: "Uploading the file to the local server" });
        const response = await fetch("/api/jobs", {
            method: "POST",
            headers: {
                "X-AIONEX-Request": "1",
                "X-AIONEX-Idempotency-Key": state.uploadAttempt.key,
            },
            body: formData,
            signal: controller.signal,
        });
        const payload = await readJsonResponse(response);
        if (!response.ok || !payload.ok) {
            throw new ApiError(
                payload.error?.message || "The file upload failed.",
                payload.error?.code,
                response.status,
                Boolean(payload.error?.retryable),
            );
        }
        state.activeJobId = payload.job_id;
        state.uploadAttempt = null;
        state.jobMonitoringStartedAt = performance.now();
        state.pollFailureCount = 0;
        updateProcessing({ stage: "upload", progress: 6, message: "File received and queued for processing" });
        pollJob(payload.job_id);
    } catch (error) {
        if (state.stoppedWaiting) return;
        state.activeJobId = null;
        endProcessing();
        const acceptanceUnknown = (
            controller.signal.reason === "upload-timeout"
            || !(error instanceof ApiError)
            || error.code === "UPLOAD_IN_PROGRESS"
        );
        if (!acceptanceUnknown) state.uploadAttempt = null;
        const message = acceptanceUnknown
            ? (error instanceof ApiError
                ? `${error.message} A retry with this unchanged file will reuse the same submission key.`
                : "The browser stopped waiting, but the server may have accepted the job. A retry with this unchanged file will reuse the same submission key instead of creating duplicate work.")
            : friendlyRequestError(error);
        const title = acceptanceUnknown ? "Upload status is unknown" : "Processing did not start";
        setInputStatus(acceptanceUnknown ? "warning" : "error", title, message, !acceptanceUnknown);
        showToast(title, message, "error");
    } finally {
        clearTimeout(uploadTimeout);
        if (state.uploadController === controller) state.uploadController = null;
    }
}

class ApiError extends Error {
    constructor(message, code = "API_ERROR", status = 0, retryable = false) {
        super(message);
        this.name = "ApiError";
        this.code = code;
        this.status = status;
        this.retryable = retryable;
    }
}

async function readJsonResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        throw new ApiError(
            "The server returned an invalid response.",
            "INVALID_RESPONSE",
            response.status,
            false,
        );
    }
    return response.json();
}

async function pollJob(jobId) {
    if (jobId !== state.activeJobId || !state.isProcessing) return;
    if (performance.now() - state.jobMonitoringStartedAt >= JOB_MONITOR_TIMEOUT_MS) {
        stopMonitoringAfterTimeout("The browser stopped checking after 20 minutes. The server may still be working.");
        return;
    }

    const controller = new AbortController();
    const requestTimeout = setTimeout(() => controller.abort("poll-request-timeout"), POLL_REQUEST_TIMEOUT_MS);
    state.pollController = controller;
    try {
        const response = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
            cache: "no-store",
            signal: controller.signal,
        });
        const payload = await readJsonResponse(response);
        if (!response.ok || !payload.ok) {
            throw new ApiError(
                payload.error?.message || "Could not retrieve processing status.",
                payload.error?.code,
                response.status,
                Boolean(payload.error?.retryable),
            );
        }
        state.pollFailureCount = 0;

        const job = payload.job;
        updateProcessing({
            stage: job.stage || "upload",
            progress: Number(job.progress || 0),
            message: job.message || "Processing",
        });

        if (job.status === "completed") {
            state.activeJobId = null;
            endProcessing();
            renderResult(job.result);
            setInputStatus("ready", "Report ready", "The local server completed transcription and analysis.", false);
            showToast("Your report is ready", "Meeting transcription and analysis completed successfully.", "success");
            return;
        }

        if (job.status === "failed") {
            state.activeJobId = null;
            endProcessing();
            if (job.result?.transcript) {
                renderPartialResult(job.result);
                setInputStatus("warning", "Structured analysis was incomplete", "The recovered transcript is available below. Review the error before retrying.", false);
                showToast("Analysis was not completed", `${job.error?.message || "The analysis step failed."} The recovered transcript is still available.`, "error");
            } else {
                setInputStatus("error", "Processing stopped", job.error?.message || "An unknown processing error occurred.", false);
                showToast("Processing stopped", job.error?.message || "An unknown processing error occurred.", "error");
            }
            return;
        }

        scheduleJobPoll(jobId, POLL_INITIAL_DELAY_MS);
    } catch (error) {
        if (state.stoppedWaiting || jobId !== state.activeJobId || !state.isProcessing) return;
        if (error instanceof ApiError) {
            const canRetry = error.retryable && (error.status === 429 || error.status >= 500);
            if (!canRetry) {
                state.activeJobId = null;
                endProcessing();
                setInputStatus("error", "Status monitoring stopped", error.message, false);
                showToast("Status monitoring stopped", error.message, "error");
                return;
            }
        }
        if (performance.now() - state.jobMonitoringStartedAt >= JOB_MONITOR_TIMEOUT_MS) {
            stopMonitoringAfterTimeout("The browser stopped checking after 20 minutes. The server may still be working.");
            return;
        }
        state.pollFailureCount += 1;
        const retryDelay = Math.min(
            POLL_MAX_DELAY_MS,
            POLL_INITIAL_DELAY_MS * (2 ** Math.min(state.pollFailureCount, 4)),
        );
        updateProcessing({
            stage: state.lastProcessingStage,
            progress: Number(elements.progressTrack.getAttribute("aria-valuenow") || 5),
            message: `Connection interrupted; checking again in ${Math.ceil(retryDelay / 1000)} seconds`,
        });
        scheduleJobPoll(jobId, retryDelay);
    } finally {
        clearTimeout(requestTimeout);
        if (state.pollController === controller) state.pollController = null;
    }
}

function scheduleJobPoll(jobId, delay) {
    clearTimeout(state.pollTimer);
    state.pollTimer = setTimeout(() => pollJob(jobId), delay);
}

function stopMonitoringAfterTimeout(message) {
    state.activeJobId = null;
    endProcessing();
    setInputStatus("warning", "Status monitoring timed out", `${message} Starting again may duplicate API usage.`, false);
    showToast("Status monitoring timed out", message, "error");
}

function stopWaitingForJob() {
    if (!state.isProcessing) return;
    const jobWasCreated = Boolean(state.activeJobId);
    state.stoppedWaiting = true;
    state.activeJobId = null;
    clearTimeout(state.pollTimer);
    state.uploadController?.abort("user-stopped-waiting");
    state.pollController?.abort("user-stopped-waiting");
    endProcessing();
    const message = jobWasCreated
        ? "Browser monitoring stopped. The server job may continue; starting again could duplicate API usage."
        : "The browser stopped waiting for the upload. Confirm server state before starting again.";
    setInputStatus("warning", "Stopped waiting — server work was not canceled", message, false);
    showToast("Stopped waiting", message, "info");
    elements.inputStatus.setAttribute("tabindex", "-1");
    elements.inputStatus.focus();
}

function beginProcessing() {
    state.isProcessing = true;
    state.lastProcessingStage = "upload";
    state.processingStartedAt = performance.now();
    state.jobMonitoringStartedAt = state.processingStartedAt;
    clearTimeout(state.pollTimer);
    clearInterval(state.processingTimer);
    elements.processingPanel.hidden = false;
    elements.inputCard.setAttribute("aria-busy", "true");
    setInputStatus("checking", "Processing is active", "Input controls are locked to keep this job tied to the selected source.", false);
    updateInputAvailability();
    state.processingTimer = setInterval(updateProcessingTimer, 250);
    updateProcessingTimer();
}

function endProcessing() {
    state.isProcessing = false;
    clearTimeout(state.pollTimer);
    clearInterval(state.processingTimer);
    state.pollTimer = null;
    state.processingTimer = null;
    elements.processingPanel.hidden = true;
    elements.inputCard.removeAttribute("aria-busy");
    updateInputAvailability();
}

function updateInputAvailability() {
    const recording = state.mediaRecorder?.state === "recording";
    const locked = state.isProcessing || recording || state.recordingStartPending;
    const canAnalyze = state.serviceReady && !state.isProcessing && Boolean(state.selectedFile);

    elements.analyzeUpload.disabled = !canAnalyze;
    elements.analyzeRecording.disabled = !canAnalyze || state.source !== "recording";
    elements.startRecording.disabled = state.isProcessing || state.recordingStartPending || !state.serviceReady;
    elements.removeFile.disabled = state.isProcessing;
    elements.discardRecording.disabled = state.isProcessing;
    elements.audioFile.disabled = state.isProcessing;
    elements.meetingContext.disabled = locked;
    elements.silenceDuration.disabled = locked;
    elements.retryHealth.disabled = state.isProcessing || state.healthChecking;
    elements.inputTabs.forEach((tab) => { tab.disabled = locked; });
    elements.dropzone.setAttribute("aria-disabled", String(state.isProcessing));
    elements.dropzone.tabIndex = state.isProcessing ? -1 : 0;
}

function setInputStatus(type, title, message, showRetry = false) {
    elements.inputStatus.classList.remove("is-checking", "is-ready", "is-error", "is-warning");
    elements.inputStatus.classList.add(`is-${type}`);
    elements.inputStatusTitle.textContent = title;
    elements.inputStatusMessage.textContent = message;
    elements.retryHealth.hidden = !showRetry;
}

function updateProcessing({ stage, progress, message }) {
    const safeProgress = Math.max(0, Math.min(100, Math.round(progress || 0)));
    if (stageOrder.includes(stage)) state.lastProcessingStage = stage;
    elements.progressPercent.textContent = `${safeProgress}%`;
    elements.progressFill.style.width = `${safeProgress}%`;
    elements.progressTrack.setAttribute("aria-valuenow", String(safeProgress));
    elements.progressTrack.setAttribute("aria-valuetext", `${safeProgress}% — ${message || "Processing"}`);
    elements.processingMessage.textContent = message || "Processing";

    if (stage === "transcription") elements.processingTitle.textContent = "Converting speech to text";
    else if (stage === "analysis") elements.processingTitle.textContent = "Analyzing the meeting";
    else if (stage === "completed") elements.processingTitle.textContent = "Preparing your report";
    else elements.processingTitle.textContent = "Processing your meeting";

    const currentIndex = Math.max(0, stageOrder.indexOf(stage));
    elements.processSteps.forEach((step, index) => {
        const current = index === currentIndex;
        const done = index < currentIndex || stage === "completed" && index <= currentIndex;
        step.classList.toggle("is-current", current);
        step.classList.toggle("is-done", done);
        if (current) step.setAttribute("aria-current", "step");
        else step.removeAttribute("aria-current");
        const label = $("b", step)?.textContent || `Stage ${index + 1}`;
        step.setAttribute("aria-label", `${label}, ${done ? "completed" : current ? "current" : "not started"}`);
    });
}

function updateProcessingTimer() {
    const elapsed = Math.max(0, (performance.now() - state.processingStartedAt) / 1000);
    elements.processingTimerDisplay.textContent = formatClock(elapsed, false);
}

function friendlyRequestError(error) {
    if (error instanceof ApiError) return error.message;
    if (error?.name === "AbortError") return "The request was canceled.";
    if (!navigator.onLine) return "You appear to be offline. Check your internet connection.";
    return "Could not reach the local server. Make sure main.py is still running.";
}

function renderPartialResult(partial) {
    const emptyMetric = { score: 0, available: false, rationale: "The analysis was not completed." };
    const emptyAnalysis = {
        title: "Recovered transcript",
        language: "Unknown",
        meeting_type: "Unknown",
        outcome_status: "Unknown",
        one_line_summary: "The transcript is available, but structured analysis was not completed.",
        executive_summary: "Transcription succeeded, but the structured analysis step was not completed.",
        management_brief: [], evidence_quality: "Limited", evidence_quality_reason: "The analysis stage was not completed.",
        topics: [], participants: [], important_sections: [], key_points: [], decisions: [],
        quote_highlights: [], action_items: [], commitments: [], deadlines: [], disagreements: [],
        opportunities: [], follow_up_plan: [], information_gaps: [], next_meeting_agenda: [],
        entities: [], risks: [], open_questions: [],
        scorecard: {
            overall: emptyMetric, clarity: emptyMetric, alignment: emptyMetric,
            decision_strength: emptyMetric, execution_readiness: emptyMetric, follow_up_readiness: emptyMetric,
            note: "A complete analysis is required to calculate scores.",
        },
        sentiment: "Unknown",
    };
    renderResult({
        ...partial,
        analysis: emptyAnalysis,
        analysis_meta: { review_requested: false, review_completed: false },
        follow_up_email: { subject: "Meeting follow-up", body: "The analysis was not completed." },
        report_markdown: "# Recovered transcript\n\nThe analysis stage was not completed.",
    });
    switchResultTab("transcript");
}

function renderResult(result) {
    if (!result?.transcript || !result?.analysis) {
        showToast("Incomplete output", "The result returned by the server is missing required data.", "error");
        return;
    }
    state.result = result;
    const analysis = result.analysis;
    const source = result.source || {};
    const stats = result.stats || {};

    elements.emptyResults.hidden = true;
    elements.results.hidden = false;
    elements.resultTitle.textContent = textOr(analysis.title, "Meeting report");
    elements.resultFilename.textContent = textOr(source.name, "Meeting file");
    elements.resultDuration.textContent = textOr(source.duration_label, "00:00:00");
    elements.resultProcessingTime.textContent = stats.processing_seconds
        ? `${formatNumber(stats.processing_seconds)} seconds to process`
        : "Recovered transcript";

    elements.statWords.textContent = formatNumber(stats.word_count || 0);
    elements.statDecisions.textContent = formatNumber(stats.decision_count ?? analysis.decisions?.length ?? 0);
    elements.statActions.textContent = formatNumber(stats.action_count ?? analysis.action_items?.length ?? 0);
    elements.statDeadlines.textContent = formatNumber(stats.deadline_count ?? analysis.deadlines?.length ?? 0);
    elements.statCommitments.textContent = formatNumber(stats.commitment_count ?? analysis.commitments?.length ?? 0);
    elements.statFollowups.textContent = formatNumber(stats.follow_up_count ?? analysis.follow_up_plan?.length ?? 0);

    elements.executiveSummary.textContent = textOr(analysis.executive_summary);
    elements.analysisLanguage.textContent = textOr(analysis.language);
    elements.analysisSentiment.textContent = textOr(analysis.sentiment);
    elements.oneLineSummary.textContent = textOr(analysis.one_line_summary);
    elements.meetingType.textContent = textOr(analysis.meeting_type, "Unknown");
    elements.outcomeStatus.textContent = textOr(analysis.outcome_status, "Unknown");
    elements.evidenceQuality.textContent = textOr(analysis.evidence_quality, "Unknown");
    elements.evidenceQualityReason.textContent = textOr(analysis.evidence_quality_reason);
    const reviewRequested = Boolean(result.analysis_meta?.review_requested);
    const reviewed = Boolean(result.analysis_meta?.review_completed);
    elements.reviewStatus.textContent = reviewed
        ? "Second-pass review complete"
        : reviewRequested
            ? "Second-pass unavailable — base analysis shown"
            : "Single-pass analysis configured";
    elements.reviewStatus.classList.toggle("is-reviewed", reviewed);
    elements.reviewStatus.classList.toggle("is-warning", reviewRequested && !reviewed);
    renderTopics(analysis.topics || []);
    renderManagementBrief(analysis.management_brief || []);
    renderScorecard(analysis.scorecard || {});
    renderImportantSections(analysis.important_sections || []);
    renderKeyPoints(analysis.key_points || []);
    renderQuotes(analysis.quote_highlights || []);
    renderDecisions(analysis.decisions || []);
    renderCommitments(analysis.commitments || []);
    renderActions(analysis.action_items || []);
    renderDeadlines(analysis.deadlines || []);
    renderDisagreements(analysis.disagreements || []);
    renderOpportunities(analysis.opportunities || []);
    renderFollowUpPlan(analysis.follow_up_plan || []);
    renderInformationGaps(analysis.information_gaps || []);
    renderAgenda(analysis.next_meeting_agenda || []);
    renderSimpleList(elements.questionsList, analysis.open_questions || [], "No explicit open questions were identified.");
    renderSimpleList(elements.risksList, analysis.risks || [], "No explicit risks or blockers were identified.");
    renderEntities(analysis.entities || [], analysis.participants || []);
    renderFollowupEmail(result.follow_up_email || {});
    renderTranscript(result.transcript.segments || []);

    if (elements.resultAudio && state.audioObjectUrl) {
        elements.resultAudio.src = state.audioObjectUrl;
        elements.resultAudio.hidden = false;
    } else if (elements.resultAudio) {
        elements.resultAudio.hidden = true;
    }

    switchResultTab("report");
    requestAnimationFrame(() => {
        scrollToElement(elements.results);
        elements.resultTitle.focus({ preventScroll: true });
    });
}

function renderTopics(topics) {
    clearNode(elements.topicList);
    if (!topics.length) {
        appendEmpty(elements.topicList, "No clear topics were extracted.");
        return;
    }
    topics.forEach((topic) => elements.topicList.append(createElement("span", "topic-chip", textOr(topic))));
}

function renderManagementBrief(items) {
    clearNode(elements.managementBrief);
    if (!items.length) {
        appendEmpty(elements.managementBrief, "No separate executive brief was generated.");
        return;
    }
    items.forEach((item, index) => {
        const row = createElement("li");
        row.append(createElement("span", "brief-index", formatNumber(index + 1)));
        row.append(createElement("p", "", textOr(item)));
        elements.managementBrief.append(row);
    });
}

function renderScorecard(scorecard) {
    const metrics = [
        ["clarity", "Conversation clarity"],
        ["alignment", "Alignment"],
        ["decision_strength", "Decision strength"],
        ["execution_readiness", "Execution readiness"],
        ["follow_up_readiness", "Follow-up readiness"],
    ];
    clearNode(elements.scorecardMetrics);
    const overall = scorecard.overall || {};
    const overallAvailable = Boolean(overall.available);
    const overallValue = clampScore(overall.score);
    elements.overallScore.textContent = overallAvailable ? formatNumber(overallValue) : "—";
    elements.overallScoreRing.setAttribute("stroke-dasharray", `${overallAvailable ? overallValue : 0} 100`);
    elements.overallScoreVisual.setAttribute(
        "aria-label",
        overallAvailable
            ? `AI-estimated meeting structure score: ${overallValue} out of 100. This is not a measure of individual performance.`
            : "AI-estimated meeting structure score unavailable because evidence is insufficient",
    );
    elements.overallScoreVisual.classList.remove("score-low", "score-medium", "score-high", "score-unavailable");
    elements.overallScoreVisual.classList.add(overallAvailable ? scoreBand(overallValue) : "score-unavailable");

    metrics.forEach(([key, label]) => {
        const metric = scorecard[key] || {};
        const available = Boolean(metric.available);
        const value = clampScore(metric.score);
        const row = createElement("div", `score-metric ${available ? scoreBand(value) : "score-unavailable"}`);
        const heading = createElement("div", "score-metric-heading");
        heading.append(createElement("span", "", label));
        heading.append(createElement("strong", "", available ? `${formatNumber(value)} / 100` : "Insufficient evidence"));
        const meter = document.createElement("meter");
        meter.min = 0;
        meter.max = 100;
        meter.low = 40;
        meter.high = 75;
        meter.optimum = 100;
        meter.value = available ? value : 0;
        meter.setAttribute("aria-label", `${label}: ${available ? value : "Unknown"}`);
        const rationale = createElement("p", "", textOr(metric.rationale, "There is not enough evidence for this metric."));
        row.append(heading, meter, rationale);
        elements.scorecardMetrics.append(row);
    });
    elements.scorecardNote.textContent = textOr(
        scorecard.note,
        "These scores are model estimates grounded in transcript evidence, not definitive measures of individual performance.",
    );
}

function clampScore(value) {
    return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function scoreBand(value) {
    if (value >= 75) return "score-high";
    if (value >= 45) return "score-medium";
    return "score-low";
}

function renderImportantSections(items) {
    clearNode(elements.importantSections);
    if (!items.length) {
        appendEmpty(elements.importantSections, "No distinct important moments were identified.");
        return;
    }
    items.forEach((item) => {
        const row = createElement("div", "timeline-item");
        row.append(createTimestampControl(item.timestamp));
        const copy = createElement("div", "timeline-copy");
        copy.append(createElement("strong", "", textOr(item.title)));
        copy.append(createElement("p", "", textOr(item.summary)));
        copy.append(createElement("small", "", `Why it matters: ${textOr(item.why_it_matters)}`));
        if (item.evidence) copy.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        row.append(copy);
        elements.importantSections.append(row);
    });
}

function renderKeyPoints(items) {
    clearNode(elements.keyPoints);
    if (!items.length) {
        appendEmpty(elements.keyPoints, "No explicit key points were found.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("div", "list-card");
        card.append(createElement("span", "list-card-marker"));
        const copy = createElement("div", "list-card-copy");
        copy.append(createElement("strong", "", textOr(item.title)));
        copy.append(createElement("p", "", textOr(item.detail)));
        if (item.evidence) copy.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        card.append(copy, createTimestampControl(item.timestamp));
        elements.keyPoints.append(card);
    });
}

function renderQuotes(items) {
    clearNode(elements.quoteHighlights);
    elements.quotesCounter.textContent = `${formatNumber(items.length)} items`;
    if (!items.length) {
        appendEmpty(elements.quoteHighlights, "No short, reliable quote could be extracted.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("blockquote", "quote-card");
        const top = createElement("div", "quote-card-top");
        top.append(createElement("span", "quote-category", textOr(item.category, "Quote")));
        top.append(createTimestampControl(item.timestamp));
        const quote = createElement("p", "", textOr(item.quote));
        const foot = createElement("footer");
        foot.append(createElement("span", "", textOr(item.significance)));
        const copy = createElement("button", "quote-copy", "Copy");
        copy.type = "button";
        copy.addEventListener("click", () => copyText(textOr(item.quote), "Quote copied"));
        foot.append(copy);
        card.append(top, quote, foot);
        elements.quoteHighlights.append(card);
    });
}

function renderDecisions(items) {
    clearNode(elements.decisionsList);
    if (!items.length) {
        appendEmpty(elements.decisionsList, "No explicit decision was recorded in this conversation.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("div", "list-card decision");
        card.append(createElement("span", "list-card-marker"));
        const copy = createElement("div", "list-card-copy");
        copy.append(createElement("strong", "", textOr(item.decision)));
        copy.append(createElement("p", "", textOr(item.rationale)));
        const meta = createElement("div", "mini-meta");
        meta.append(createElement("span", "", `Owner: ${textOr(item.owner, "Not specified")}`));
        copy.append(meta);
        if (item.evidence) copy.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        card.append(copy, createTimestampControl(item.timestamp));
        elements.decisionsList.append(card);
    });
}

function renderCommitments(items) {
    clearNode(elements.commitmentsList);
    if (!items.length) {
        appendEmpty(elements.commitmentsList, "No explicit commitment was recorded in the conversation.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("div", "list-card commitment");
        card.append(createElement("span", "list-card-marker"));
        const copy = createElement("div", "list-card-copy");
        copy.append(createElement("strong", "", textOr(item.commitment)));
        const meta = createElement("div", "mini-meta");
        meta.append(createElement("span", "", `Owner: ${textOr(item.owner, "Not specified")}`));
        meta.append(createElement("span", "", `Deadline: ${textOr(item.deadline, "Not specified")}`));
        copy.append(meta);
        if (item.evidence) copy.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        card.append(copy, createTimestampControl(item.timestamp));
        elements.commitmentsList.append(card);
    });
}

function appendDefinition(list, term, description) {
    list.append(createElement("dt", "", term), createElement("dd", "", description));
}

function createPriorityBadge(priority) {
    const value = textOr(priority, "Unknown");
    const classMap = { High: "priority-high", Medium: "priority-medium", Low: "priority-low" };
    return createElement("span", `priority-badge ${classMap[value] || ""}`.trim(), value);
}

function renderDeadlines(items) {
    clearNode(elements.deadlinesList);
    if (!items.length) {
        appendEmpty(elements.deadlinesList, "No explicit execution deadline or date was recorded.");
        return;
    }
    items.forEach((item) => {
        const row = createElement("div", "deadline-item");
        row.append(createElement("div", "deadline-date", textOr(item.deadline, "Not specified")));
        const copy = createElement("div", "deadline-copy");
        copy.append(createElement("strong", "", textOr(item.subject)));
        copy.append(createElement("span", "", `Owner: ${textOr(item.owner, "Not specified")} · Mentioned at: ${textOr(item.timestamp, "Unknown")}`));
        row.append(copy);
        elements.deadlinesList.append(row);
    });
}

function renderDisagreements(items) {
    clearNode(elements.disagreementsList);
    if (!items.length) {
        appendEmpty(elements.disagreementsList, "No explicit disagreement was identified.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("article", "insight-card disagreement-card");
        const heading = createElement("div", "insight-card-heading");
        const status = textOr(item.status, "Unknown");
        const statusClass = status === "Resolved" ? "is-resolved" : status === "Unresolved" ? "is-open" : "";
        heading.append(createElement("strong", "", textOr(item.topic)));
        heading.append(createElement("span", `status-badge ${statusClass}`.trim(), status));
        const viewpoints = createElement("div", "viewpoint-list");
        (item.viewpoints || []).forEach((viewpoint, index) => {
            const view = createElement("div", "viewpoint-item");
            view.append(createElement("b", "", `Viewpoint ${formatNumber(index + 1)}`));
            view.append(createElement("p", "", textOr(viewpoint.statement)));
            const meta = createElement("div", "viewpoint-meta");
            meta.append(createTimestampControl(viewpoint.timestamp));
            if (viewpoint.evidence) meta.append(createElement("q", "evidence-quote", textOr(viewpoint.evidence)));
            view.append(meta);
            viewpoints.append(view);
        });
        card.append(heading, viewpoints);
        card.append(createElement("p", "insight-resolution", `Resolution: ${textOr(item.resolution, "Unresolved")}`));
        elements.disagreementsList.append(card);
    });
}

function renderOpportunities(items) {
    clearNode(elements.opportunitiesList);
    if (!items.length) {
        appendEmpty(elements.opportunitiesList, "No clear opportunity was extracted from the conversation.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("article", "insight-card opportunity-card");
        const heading = createElement("div", "insight-card-heading");
        heading.append(createElement("strong", "", textOr(item.opportunity)));
        heading.append(createElement("span", "origin-badge", textOr(item.origin)));
        card.append(heading);
        card.append(createElement("p", "", textOr(item.expected_impact)));
        card.append(createElement("div", "suggested-next-step", `Suggested next step: ${textOr(item.suggested_next_step)}`));
        const meta = createElement("div", "insight-meta");
        meta.append(createTimestampControl(item.timestamp));
        if (item.evidence) meta.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        card.append(meta);
        elements.opportunitiesList.append(card);
    });
}

function renderFollowUpPlan(items) {
    clearNode(elements.followUpPlan);
    if (!items.length) {
        appendEmpty(elements.followUpPlan, "No additional follow-up plan was suggested.");
        return;
    }
    items.forEach((item, index) => {
        const card = createElement("article", "followup-item");
        card.append(createElement("span", "followup-number", formatNumber(index + 1)));
        const copy = createElement("div", "followup-copy");
        const heading = createElement("div", "followup-heading");
        heading.append(createElement("strong", "", textOr(item.item)));
        heading.append(createElement("span", "origin-badge", textOr(item.origin)));
        copy.append(heading, createElement("p", "", textOr(item.reason)));
        const meta = createElement("div", "mini-meta");
        meta.append(createElement("span", "", `Owner: ${textOr(item.owner, "Not specified")}`));
        meta.append(createElement("span", "", `Deadline: ${textOr(item.deadline, "Not specified")}`));
        meta.append(createTimestampControl(item.timestamp));
        copy.append(meta);
        if (item.evidence) copy.append(createElement("q", "evidence-quote", textOr(item.evidence)));
        card.append(copy);
        elements.followUpPlan.append(card);
    });
}

function renderInformationGaps(items) {
    clearNode(elements.informationGaps);
    if (!items.length) {
        appendEmpty(elements.informationGaps, "No important information gaps were recorded.");
        return;
    }
    items.forEach((item) => {
        const card = createElement("article", "insight-card gap-card");
        card.append(createElement("strong", "", textOr(item.gap)));
        card.append(createElement("p", "", `Impact: ${textOr(item.impact)}`));
        card.append(createElement("div", "suggested-next-step", `Suggested resolution: ${textOr(item.resolution_path)}`));
        elements.informationGaps.append(card);
    });
}

function renderAgenda(items) {
    clearNode(elements.nextMeetingAgenda);
    if (!items.length) {
        appendEmpty(elements.nextMeetingAgenda, "No next-meeting agenda was suggested.");
        return;
    }
    items.forEach((item, index) => {
        const row = createElement("article", "agenda-item");
        row.append(createElement("span", "agenda-index", formatNumber(index + 1)));
        const copy = createElement("div");
        copy.append(createElement("strong", "", textOr(item.topic)));
        copy.append(createElement("p", "", textOr(item.objective)));
        row.append(copy, createPriorityBadge(item.priority));
        elements.nextMeetingAgenda.append(row);
    });
}

function renderFollowupEmail(email) {
    elements.followupEmailSubject.textContent = textOr(email.subject, "Meeting follow-up");
    elements.followupEmailBody.textContent = textOr(email.body, "No email draft is available.");
}

function renderSimpleList(container, items, emptyMessage) {
    clearNode(container);
    if (!items.length) {
        appendEmpty(container, emptyMessage);
        return;
    }
    items.forEach((item) => container.append(createElement("div", "simple-list-item", textOr(item))));
}

function renderEntities(entities, participants) {
    clearNode(elements.entitiesList);
    const merged = [...entities];
    participants.forEach((name) => {
        if (!merged.some((item) => String(item.name).trim() === String(name).trim())) {
            merged.unshift({ name, category: "Person", context: "This name was explicitly mentioned in the meeting." });
        }
    });
    if (!merged.length) {
        appendEmpty(elements.entitiesList, "No important person, date, or number was explicitly identified.");
        return;
    }
    merged.forEach((item) => {
        const card = createElement("div", "entity-item");
        card.append(createElement("strong", "", textOr(item.name)));
        card.append(createElement("span", "", textOr(item.category, "Other")));
        card.append(createElement("p", "", textOr(item.context)));
        elements.entitiesList.append(card);
    });
}

function renderTranscript(segments) {
    clearNode(elements.transcriptList);
    elements.transcriptSearch.value = "";
    clearTimeout(state.transcriptSearchTimer);
    state.transcriptSegmentNodes = [];
    state.transcriptSegmentTimes = [];
    state.activeTranscriptIndex = -1;
    if (!segments.length) {
        appendEmpty(elements.transcriptList, "No time-coded transcript is available.");
        elements.transcriptResultsNote.textContent = "";
        return;
    }
    segments.forEach((segment) => {
        const row = createElement("div", "transcript-segment");
        row.dir = "auto";
        row.dataset.searchText = normalizeSearchText(segment.text);
        const start = Number(segment.start || 0);
        const end = Number(segment.end || segment.start || 0);
        row.dataset.start = String(start);
        row.dataset.end = String(end);
        row.append(createTimestampControl(formatTimestampRange(segment.start, segment.end)));
        row.append(createElement("p", "", textOr(segment.text)));
        elements.transcriptList.append(row);
        state.transcriptSegmentNodes.push(row);
        state.transcriptSegmentTimes.push({ start, end });
    });
    elements.transcriptResultsNote.textContent = `${formatNumber(segments.length)} time-coded segments`;
}

function createTimestampControl(timestamp, seekable = true) {
    const value = textOr(timestamp, "Unknown");
    const seconds = timestampToSeconds(value);
    if (seekable && seconds !== null && state.audioObjectUrl) {
        const button = createElement("button", "timestamp-button", value);
        button.type = "button";
        button.title = "Play audio from this time";
        button.addEventListener("click", () => seekAudio(seconds));
        return button;
    }
    return createElement("span", "timestamp-label", value);
}

function timestampToSeconds(value) {
    const firstTimestamp = String(value || "").match(/(\d{1,2}):(\d{2}):(\d{2})/);
    if (!firstTimestamp) return null;
    return Number(firstTimestamp[1]) * 3600 + Number(firstTimestamp[2]) * 60 + Number(firstTimestamp[3]);
}

function seekAudio(seconds) {
    const audio = elements.resultAudio || elements.uploadAudioPreview;
    if (!audio || !state.audioObjectUrl) {
        showToast("Preview unavailable", "The original file is not available for playback in this session.", "info");
        return;
    }
    if (!audio.src) audio.src = state.audioObjectUrl;
    audio.currentTime = Math.max(0, seconds);
    audio.play().catch(() => {
        showToast("Playback was blocked", "Press the audio player's play button once, then select the timestamp again.", "info");
    });
}

function bindResultControls() {
    elements.newAnalysis.addEventListener("click", resetApplication);
    elements.printReport.addEventListener("click", () => window.print());
    elements.copyReport.addEventListener("click", async () => {
        if (!state.result) return;
        await copyText(state.result.report_markdown || JSON.stringify(state.result.analysis, null, 2), "Report copied");
    });
    elements.copySummary.addEventListener("click", async () => {
        if (!state.result) return;
        await copyText(state.result.analysis?.executive_summary || "", "Summary copied");
    });
    elements.copyFollowupEmail.addEventListener("click", async () => {
        if (!state.result) return;
        const email = state.result.follow_up_email || {};
        await copyText(`Subject: ${textOr(email.subject, "Meeting follow-up")}\n\n${textOr(email.body, "")}`, "Follow-up email copied");
    });
    elements.copyTranscript.addEventListener("click", async () => {
        if (!state.result) return;
        await copyText(state.result.transcript?.timestamped || state.result.transcript?.plain || "", "Transcript copied");
    });
    elements.downloadReport.addEventListener("click", () => {
        if (!state.result) return;
        downloadBlob(state.result.report_markdown || "", "meeting-report.md", "text/markdown;charset=utf-8");
    });
    elements.downloadJson.addEventListener("click", () => {
        if (!state.result) return;
        downloadBlob(JSON.stringify(state.result, null, 2), "meeting-analysis.json", "application/json;charset=utf-8");
    });
    elements.downloadTranscript.addEventListener("click", () => {
        if (!state.result) return;
        downloadBlob(state.result.transcript?.timestamped || state.result.transcript?.plain || "", "meeting-transcript.txt", "text/plain;charset=utf-8");
    });
    elements.transcriptSearch.addEventListener("input", scheduleTranscriptFilter);
    elements.clearTranscriptSearch.addEventListener("click", () => {
        elements.transcriptSearch.value = "";
        clearTimeout(state.transcriptSearchTimer);
        filterTranscript();
        elements.transcriptSearch.focus();
    });
    elements.actionFilters.forEach((button) => {
        button.addEventListener("click", () => setActionFilter(button.dataset.actionFilter || "all"));
    });
    elements.resultAudio.addEventListener("timeupdate", () => highlightTranscriptSegment(elements.resultAudio.currentTime));
}

function scheduleTranscriptFilter() {
    clearTimeout(state.transcriptSearchTimer);
    state.transcriptSearchTimer = setTimeout(filterTranscript, TRANSCRIPT_SEARCH_DELAY_MS);
}

function filterTranscript() {
    const query = normalizeSearchText(elements.transcriptSearch.value);
    const segments = state.transcriptSegmentNodes;
    let matches = 0;
    segments.forEach((segment) => {
        const match = !query || segment.dataset.searchText.includes(query);
        segment.hidden = !match;
        segment.classList.toggle("is-match", Boolean(query && match));
        if (match) matches += 1;
    });
    elements.transcriptResultsNote.textContent = query
        ? `${formatNumber(matches)} of ${formatNumber(segments.length)} segments match`
        : `${formatNumber(segments.length)} time-coded segments`;
}

function normalizeSearchText(value) {
    return String(value || "")
        .normalize("NFKD")
        .replace(/\p{M}+/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLocaleLowerCase();
}

function highlightTranscriptSegment(currentTime) {
    const time = Number(currentTime || 0);
    let low = 0;
    let high = state.transcriptSegmentTimes.length - 1;
    let match = -1;
    while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        if (state.transcriptSegmentTimes[middle].start <= time) {
            match = middle;
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }
    if (match >= 0) {
        const segment = state.transcriptSegmentTimes[match];
        if (time >= Math.max(segment.end, segment.start + 0.25)) match = -1;
    }
    if (match === state.activeTranscriptIndex) return;
    if (state.activeTranscriptIndex >= 0) {
        state.transcriptSegmentNodes[state.activeTranscriptIndex]?.classList.remove("is-playing");
    }
    if (match >= 0) state.transcriptSegmentNodes[match]?.classList.add("is-playing");
    state.activeTranscriptIndex = match;
}

function resetApplication() {
    if (state.isProcessing) return;
    state.activeJobId = null;
    clearDisplayedResult();
    elements.meetingContext.value = "";
    elements.contextCount.textContent = "0 / 500";
    clearSelectedFile();
    switchInputMode("upload");
    switchResultTab("report");
    renderServiceStatus();
    scrollToElement($(".workspace"));
    requestAnimationFrame(() => elements.dropzone.focus({ preventScroll: true }));
}

function clearDisplayedResult() {
    state.result = null;
    state.completedActions.clear();
    state.currentActions = [];
    state.transcriptSegmentNodes = [];
    state.transcriptSegmentTimes = [];
    state.activeTranscriptIndex = -1;
    elements.results.hidden = true;
    elements.emptyResults.hidden = false;
    elements.reviewStatus.classList.remove("is-reviewed", "is-warning");
    if (elements.resultAudio) {
        elements.resultAudio.pause();
        elements.resultAudio.removeAttribute("src");
        elements.resultAudio.load();
        elements.resultAudio.hidden = true;
    }
}

function prefersReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function scrollToElement(element) {
    element?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

async function copyText(text, successMessage) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.className = "sr-only";
            document.body.append(textarea);
            textarea.select();
            document.execCommand("copy");
            textarea.remove();
        }
        showToast(successMessage, "The content is now in your clipboard.", "success");
    } catch (_error) {
        showToast("Copy failed", "The browser did not allow clipboard access.", "error");
    }
}

function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
}

async function checkHealth() {
    if (state.healthChecking && elements.retryHealth.disabled) return;
    state.healthChecking = true;
    state.serviceReady = false;
    setInputStatus("checking", "Checking service readiness", "Analysis controls will unlock when the local server is ready.", false);
    updateInputAvailability();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("health-timeout"), 5_000);
    try {
        const response = await fetch("/api/health", { cache: "no-store", signal: controller.signal });
        const health = await readJsonResponse(response);
        if (!response.ok || !health.ok) throw new ApiError("The local server health check failed.", "HEALTH_CHECK_FAILED");
        elements.transcriptionModel.textContent = health.transcription_model || "whisper-1";
        elements.analysisModel.textContent = health.analysis_model || "OpenAI";
        state.serviceReady = Boolean(health.ready);
        state.ffmpegAvailable = Boolean(health.ffmpeg_available);
        state.ffprobeAvailable = Boolean(health.ffprobe_available);
        state.analysisReviewEnabled = Boolean(health.analysis_review_enabled);
        elements.fileDuration.title = state.ffprobeAvailable
            ? (state.ffmpegAvailable ? "" : "FFmpeg is required for files larger than 24 MB.")
            : "FFprobe is required for compressed formats; WAV can be validated without it.";
        renderServiceStatus();
    } catch (error) {
        state.serviceReady = false;
        state.ffmpegAvailable = null;
        state.ffprobeAvailable = null;
        elements.healthPill.classList.add("is-error");
        elements.healthPill.classList.remove("is-ready");
        elements.healthText.textContent = "Server unavailable";
        elements.healthPill.title = "Server unavailable";
        const message = controller.signal.reason === "health-timeout"
            ? "The local server did not answer within five seconds. Confirm it is running, then check again."
            : friendlyRequestError(error);
        setInputStatus("error", "Local server unavailable", message, true);
    } finally {
        clearTimeout(timeout);
        state.healthChecking = false;
        updateInputAvailability();
    }
}

function renderServiceStatus() {
    if (!state.serviceReady) {
        elements.healthPill.classList.add("is-error");
        elements.healthPill.classList.remove("is-ready");
        elements.healthText.textContent = "API key not configured";
        elements.healthPill.title = "API key not configured";
        setInputStatus(
            "error",
            "OpenAI API key is not configured",
            "Add OPENAI_API_KEY to the local .env file, restart the server, then check again.",
            true,
        );
        return;
    }

    elements.healthPill.classList.add("is-ready");
    elements.healthPill.classList.remove("is-error");
    elements.healthText.textContent = "Service ready";
    elements.healthPill.title = "Service ready";
    const reviewCopy = state.analysisReviewEnabled
        ? " Second-pass review is enabled and may consume additional API quota."
        : " Single-pass analysis is configured.";
    if (state.ffprobeAvailable === false) {
        setInputStatus(
            "warning",
            "Service ready; compressed formats need FFprobe",
            `Install FFprobe for MP3, MP4, M4A, MPEG, or WebM input. WAV remains available.${reviewCopy}`,
            false,
        );
    } else if (state.ffmpegAvailable === false) {
        setInputStatus(
            "warning",
            "Service ready; files over 24 MB need FFmpeg",
            `Choose a file up to 24 MB or install FFmpeg before using larger uploads.${reviewCopy}`,
            false,
        );
    } else {
        setInputStatus("ready", "Service ready", `Audio remains local until you explicitly choose Analyze.${reviewCopy}`, false);
    }
}

function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null && text !== "") {
        element.textContent = String(text);
        if (["P", "Q", "STRONG", "DD", "BLOCKQUOTE"].includes(element.tagName)) element.dir = "auto";
    }
    return element;
}

function clearNode(node) {
    while (node.firstChild) node.firstChild.remove();
}

function appendEmpty(container, message) {
    container.append(createElement("div", "empty-card-state", message));
}

function textOr(value, fallback = "Not specified") {
    const text = String(value ?? "").trim();
    return text || fallback;
}

function formatBytes(bytes) {
    const value = Number(bytes || 0);
    if (value < 1024) return `${value} B`;
    if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
    if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
    return `${(value / 1024 ** 3).toFixed(1)} GB`;
}

function formatNumber(value) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(Number(value || 0));
}

function formatDuration(seconds) {
    return formatClock(seconds, true);
}

function formatClock(seconds, includeHours) {
    const total = Math.max(0, Math.floor(Number(seconds || 0)));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const parts = includeHours || hours > 0
        ? [hours, minutes, secs]
        : [minutes, secs];
    return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

function formatTimestampRange(start, end) {
    return `${formatClock(start, true)} - ${formatClock(end, true)}`;
}

function showToast(title, message, type = "info") {
    const toast = createElement("div", `toast is-${type}`);
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    const copy = createElement("div");
    copy.append(createElement("strong", "", title));
    copy.append(createElement("p", "", message));
    const close = createElement("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss notification");
    close.addEventListener("click", () => toast.remove());
    toast.append(copy, close);
    elements.toastRegion.append(toast);
    setTimeout(() => toast.remove(), type === "error" ? 9000 : 5500);
}
function renderActions(items) {
    state.currentActions = items;
    state.completedActions.clear();
    state.actionFilter = "all";
    elements.actionsCounter.textContent = `${formatNumber(items.length)} items`;
    elements.actionFilters.forEach((button) => {
        const active = button.dataset.actionFilter === "all";
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
    renderActionRows();
    updateActionProgress();
}

function renderActionRows() {
    clearNode(elements.actionsTableBody);
    clearNode(elements.actionCards);

    const visibleItems = state.currentActions
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => actionMatchesFilter(item, state.actionFilter));

    if (!state.currentActions.length || !visibleItems.length) {
        const message = state.currentActions.length
            ? "No actions match this filter."
            : "No explicit trackable action was recorded.";
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.textContent = message;
        row.append(cell);
        elements.actionsTableBody.append(row);
        appendEmpty(elements.actionCards, message);
        return;
    }

    visibleItems.forEach(({ item, index }) => {
        const completed = state.completedActions.has(index);
        const row = document.createElement("tr");
        row.dataset.actionIndex = String(index);
        row.classList.toggle("is-completed", completed);

        const statusCell = document.createElement("td");
        statusCell.append(createActionCheckbox(index, completed));
        const taskCell = document.createElement("td");
        taskCell.append(createElement("strong", "action-task-text", textOr(item.task)));
        if (item.evidence) taskCell.append(createElement("q", "action-evidence", textOr(item.evidence)));
        const ownerCell = createElement("td", "", textOr(item.owner, "Not specified"));
        const deadlineCell = createElement("td", "", textOr(item.deadline, "Not specified"));
        const priorityCell = document.createElement("td");
        priorityCell.append(createPriorityBadge(item.priority));
        const timestampCell = document.createElement("td");
        timestampCell.append(createTimestampControl(item.timestamp));
        row.append(statusCell, taskCell, ownerCell, deadlineCell, priorityCell, timestampCell);
        elements.actionsTableBody.append(row);

        const card = createElement("article", "action-mobile-card");
        card.dataset.actionIndex = String(index);
        card.classList.toggle("is-completed", completed);
        const cardHeading = createElement("div", "action-mobile-heading");
        cardHeading.append(createActionCheckbox(index, completed));
        cardHeading.append(createElement("strong", "", textOr(item.task)));
        const list = document.createElement("dl");
        appendDefinition(list, "Owner", textOr(item.owner, "Not specified"));
        appendDefinition(list, "Deadline", textOr(item.deadline, "Not specified"));
        appendDefinition(list, "Priority", textOr(item.priority, "Unknown"));
        appendDefinition(list, "Mentioned at", textOr(item.timestamp, "Unknown"));
        card.append(cardHeading, list);
        if (item.evidence) card.append(createElement("q", "action-evidence", textOr(item.evidence)));
        elements.actionCards.append(card);
    });
}

function actionMatchesFilter(item, filter) {
    if (filter === "high") return item.priority === "High";
    if (filter === "unassigned") return isUnspecified(item.owner);
    if (filter === "no-deadline") return isUnspecified(item.deadline);
    return true;
}

function isUnspecified(value) {
    const normalized = String(value || "").trim();
    return !normalized || ["Not specified", "Unknown", "Unknown speaker"].includes(normalized);
}

function createActionCheckbox(index, checked) {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "action-checkbox";
    checkbox.checked = checked;
    checkbox.dataset.actionCheck = String(index);
    checkbox.setAttribute("aria-label", `Mark action ${formatNumber(index + 1)} as complete`);
    checkbox.addEventListener("change", () => toggleActionCompletion(index, checkbox.checked));
    return checkbox;
}

function toggleActionCompletion(index, completed) {
    if (completed) state.completedActions.add(index);
    else state.completedActions.delete(index);
    $$("[data-action-check]").forEach((checkbox) => {
        if (Number(checkbox.dataset.actionCheck) === index) checkbox.checked = completed;
    });
    $$("[data-action-index]").forEach((item) => {
        if (Number(item.dataset.actionIndex) === index) item.classList.toggle("is-completed", completed);
    });
    updateActionProgress();
}

function updateActionProgress() {
    const total = state.currentActions.length;
    const completed = state.completedActions.size;
    elements.actionProgress.max = Math.max(total, 1);
    elements.actionProgress.value = completed;
    elements.actionProgress.textContent = total ? `${Math.round((completed / total) * 100)}%` : "0%";
    elements.actionProgressLabel.textContent = `${formatNumber(completed)} of ${formatNumber(total)} complete`;
}

function setActionFilter(filter) {
    state.actionFilter = filter;
    elements.actionFilters.forEach((button) => {
        const active = button.dataset.actionFilter === filter;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
    renderActionRows();
}
