const CHILD_SPEECH_TEXT = "<CHILD SPEECH>";

/** Clock label for a Whisper phrase, from seconds into the recording. */
export function formatTranscriptClock(seconds) {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) return "0:00.0";
    const totalTenths = Math.round(value * 10);
    const mins = Math.floor(totalTenths / 600);
    const remTenths = totalTenths % 600;
    const wholeSecs = Math.floor(remTenths / 10);
    const tenths = remTenths % 10;
    return `${mins}:${String(wholeSecs).padStart(2, "0")}.${tenths}`;
}

/** Format recording duration as "M min S sec" without "0 min 60 sec" rollover. */
export function formatDurationMinSec(seconds) {
    if (seconds == null || seconds === "") return "—";
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) return "—";
    const totalSecs = Math.round(value);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins} min ${secs} sec`;
}

/**
 * True if a recording has any visible transcript content — either adult
 * `transcript` text or at least one non-empty timed segment (e.g., child-only).
 */
export function hasTranscriptContent(record) {
    if (String(record?.transcript || "").trim().length > 0) return true;
    const segments = record?.timedSegments;
    if (!Array.isArray(segments) || segments.length === 0) return false;
    return segments.some((seg) => seg && String(seg.text || "").trim().length > 0);
}

/**
 * Plain-text transcript formatter for `.txt` and Excel exports.
 * When speaker-tagged timedSegments exist (adult + child), emits readable
 * "Adult: ..." / "Child: ..." lines while preserving legacy plain transcripts.
 */
export function formatExportTranscript(record) {
    const segments = Array.isArray(record?.timedSegments) ? record.timedSegments : [];
    const hasSpeakerTags = segments.some(
        (seg) => seg && (seg.speaker === "adult" || seg.speaker === "child") && String(seg.text || "").trim()
    );
    if (!hasSpeakerTags) {
        return record?.transcript || "";
    }
    const lines = [];
    let currentSpeaker = null;
    let currentParts = [];
    const flush = () => {
        if (!currentParts.length) return;
        const prefix = currentSpeaker === "child" ? "Child" : "Adult";
        lines.push(`${prefix}: ${currentParts.join(" ")}`);
        currentParts = [];
    };
    for (const seg of segments) {
        const text = String(seg?.text || "").trim();
        if (!text) continue;
        const speaker = seg?.speaker === "child" ? "child" : "adult";
        if (speaker !== currentSpeaker) {
            flush();
            currentSpeaker = speaker;
        }
        if (text === CHILD_SPEECH_TEXT && currentParts[currentParts.length - 1] === CHILD_SPEECH_TEXT) {
            continue;
        }
        currentParts.push(text);
    }
    flush();
    return lines.join("\n") || record?.transcript || "";
}
