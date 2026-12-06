import { formatTranscriptClock } from "../utils/timedSegments.js";
import { highlightRAGSegments } from "../utils/ragHighlightSegments.js";

const CHILD_SPEECH_TEXT = "<CHILD SPEECH>";

/**
 * Map adult-transcript RAG highlight spans onto individual non-child timed rows.
 * Child turns are never highlighted because all metrics and RAG classifications
 * are computed strictly from adult talk.
 */
function mapRagSegmentsToAdultRows(rows, ragSegments) {
    const byRow = new Map();
    if (!Array.isArray(ragSegments) || ragSegments.length === 0) return byRow;

    const adultEntries = [];
    const parts = [];
    let offset = 0;
    for (let i = 0; i < rows.length; i++) {
        const seg = rows[i];
        const text = String(seg.text || "").trim();
        if (!text || seg.speaker === "child" || text === CHILD_SPEECH_TEXT) continue;
        if (parts.length > 0) offset += 1; // joining space
        const start = offset;
        const end = start + text.length;
        adultEntries.push({ rowIndex: i, text, start, end });
        parts.push(text);
        offset = end;
    }
    if (adultEntries.length === 0) return byRow;

    const joinedAdult = parts.join(" ");
    const joinedLower = joinedAdult.toLowerCase();
    const cursorsByCategory = new Map();

    for (const ragSeg of ragSegments) {
        const phrase = String(ragSeg?.text || "").trim();
        if (!phrase) continue;
        const phraseLower = phrase.toLowerCase();

        let matchStart = -1;
        let matchEnd = -1;
        const sIdx = Number(ragSeg.startIndex);
        const eIdx = Number(ragSeg.endIndex);
        if (
            Number.isFinite(sIdx) &&
            Number.isFinite(eIdx) &&
            sIdx >= 0 &&
            eIdx > sIdx &&
            eIdx <= joinedAdult.length &&
            joinedLower.slice(sIdx, eIdx) === phraseLower
        ) {
            matchStart = sIdx;
            matchEnd = eIdx;
        } else {
            const cat = ragSeg.category || "";
            const cursor = cursorsByCategory.get(cat) ?? 0;
            let idx = joinedLower.indexOf(phraseLower, cursor);
            if (idx === -1 && cursor > 0) {
                idx = joinedLower.indexOf(phraseLower);
            }
            if (idx !== -1) {
                matchStart = idx;
                matchEnd = idx + phrase.length;
                cursorsByCategory.set(cat, matchEnd);
            }
        }

        if (matchStart === -1 || matchEnd <= matchStart) continue;

        for (const entry of adultEntries) {
            if (entry.end <= matchStart) continue;
            if (entry.start >= matchEnd) break;
            const localStart = Math.max(0, matchStart - entry.start);
            const localEnd = Math.min(entry.text.length, matchEnd - entry.start);
            if (localEnd <= localStart) continue;
            if (!byRow.has(entry.rowIndex)) byRow.set(entry.rowIndex, []);
            byRow.get(entry.rowIndex).push({
                text: entry.text.slice(localStart, localEnd),
                category: ragSeg.category,
                startIndex: localStart,
                endIndex: localEnd,
            });
        }
    }

    return byRow;
}

/**
 * Phrase list with start and end times (and optional Adult / Child speaker tag).
 * Highlights RAG skill spans on adult turns when `ragSegments` is provided.
 * Renders the plain transcript when the recording has no timed phrases.
 */
export default function TimedTranscript({ segments, ragSegments, fallback }) {
    const rows = Array.isArray(segments)
        ? segments.filter((segment) => segment && String(segment.text || "").trim())
        : [];

    if (rows.length === 0) return fallback ?? null;

    const highlightsByRow = mapRagSegmentsToAdultRows(rows, ragSegments);

    return (
        <ol className="space-y-2">
            {rows.map((segment, index) => {
                const isChild = segment.speaker === "child";
                const isAdult = segment.speaker === "adult";
                const text = String(segment.text || "").trim();
                const rowHighlights = !isChild ? highlightsByRow.get(index) : null;
                return (
                    <li
                        key={`${segment.start}-${segment.end}-${index}`}
                        className={`flex items-start gap-2.5 text-sm sm:text-base leading-relaxed ${
                            isChild ? "text-base-content/75" : ""
                        }`}
                    >
                        <span className="shrink-0 pt-0.5 font-mono text-xs text-base-content/60 tabular-nums">
                            {formatTranscriptClock(segment.start)}–{formatTranscriptClock(segment.end)}
                        </span>
                        {(isAdult || isChild) && (
                            <span
                                className={`badge badge-xs shrink-0 mt-1 font-medium ${
                                    isChild ? "badge-secondary badge-outline" : "badge-primary badge-outline"
                                }`}
                                data-testid={`speaker-badge-${segment.speaker}`}
                            >
                                {isChild ? "Child" : "Adult"}
                            </span>
                        )}
                        <span className="min-w-0 break-words">
                            {rowHighlights && rowHighlights.length > 0
                                ? highlightRAGSegments(text, rowHighlights)
                                : text}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}
