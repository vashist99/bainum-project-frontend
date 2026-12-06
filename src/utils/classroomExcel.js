import ExcelJS from "exceljs";
import { formatObservationCommentsCell } from "./observationCard.js";
import { activityBucket } from "../lib/talkMetrics.js";
import { formatTranscriptClock } from "./timedSegments.js";

const LAYER1_COLUMNS = [
    { header: "Different Words", key: "differentWords", width: 16 },
    { header: "Word Variety (%)", key: "wordVariety", width: 16 },
    { header: "Why/How Questions", key: "whyHow", width: 18 },
    { header: "What/When/Where Questions", key: "whatWhenWhere", width: 26 },
    { header: "Ideas (Utterances)", key: "ideas", width: 18 },
    { header: "Words per Idea", key: "wordsPerIdea", width: 16 },
    { header: "Connecting Words", key: "connectingWords", width: 18 },
    { header: "Content Words", key: "contentWords", width: 16 },
    { header: "Big-Idea Phrases", key: "bigIdeaPhrases", width: 16 },
    { header: "Activity Bucket", key: "activityBucket", width: 24 },
];

function layer1Cells(rec) {
    const features = rec?.languageFeatures;
    const context = rec?.activityContext === "home" ? "home" : "school";
    const num = (value) => (features && value != null ? value : "");
    return {
        differentWords: num(features?.uniqueWordCount),
        wordVariety: features?.varietyRatio == null ? "" : Math.round(features.varietyRatio * 100),
        whyHow: num(features?.whyHowQuestionCount),
        whatWhenWhere: num(features?.whatWhenWhereQuestionCount),
        ideas: num(features?.utteranceCount),
        wordsPerIdea: num(features?.meanUtteranceLength),
        connectingWords: num(features?.conjunctionCount),
        contentWords: num(features?.rareWordCount),
        bigIdeaPhrases: num(features?.genericPhraseCount),
        activityBucket: activityBucket(rec?.activity, context),
    };
}

/**
 * Build an `ExcelJS.Workbook` of transcripts for both `/classrooms/:id`
 * and `/teacher-profile`.
 *
 * Uses a two-sheet layout:
 *   1. `Recordings` — 1 summary row per recording (all metrics, WPM,
 *      Layer 1 counts including split Why/How and What/When/Where questions).
 *   2. `Transcripts` — 1 row per turn per recording, with separate cells
 *      for `Recording #`, `Turn #`, `Start Time`, `End Time`, `Speaker`,
 *      and `Transcript` text. Legacy recordings without `timedSegments`
 *      fall back to a single row with the plain transcript text.
 *
 * Date cells are written as real `Date` values (not strings) and
 * formatted `mm/dd/yyyy` so users can re-sort/filter in Excel.
 *
 * @param {string} title - Workbook title metadata.
 * @param {Array} recordings - Items shaped by either
 *   `GET /api/classrooms/:id/transcripts` or
 *   `GET /api/assessments/teacher/:id`.
 * @param {{ includeActivityContext?: boolean }} [options]
 * @returns {ExcelJS.Workbook}
 */
export function buildTranscriptsWorkbook(title, recordings, options = {}) {
    const includeActivityContext = Boolean(options.includeActivityContext);

    const wb = new ExcelJS.Workbook();
    wb.creator = "CATTAC";
    wb.created = new Date();
    const safeTitle = String(title || "Transcripts").trim() || "Transcripts";
    wb.title = `${safeTitle} transcripts`;

    buildTwoSheets(wb, recordings, { includeActivityContext });
    return wb;
}

/**
 * Classroom workbook helper (two-sheet layout without Activity Context).
 */
export function buildClassroomWorkbook(classroomName, recordings) {
    return buildTranscriptsWorkbook(classroomName, recordings, {
        includeActivityContext: false,
    });
}

function buildTwoSheets(wb, recordings, { includeActivityContext = false } = {}) {
    const contextCol = includeActivityContext
        ? [{ header: "Activity Context", key: "activityContext", width: 16 }]
        : [];

    const recordingsSheet = wb.addWorksheet("Recordings");
    recordingsSheet.columns = [
        { header: "Recording #", key: "recordingNumber", width: 13 },
        { header: "Date", key: "date", width: 12 },
        { header: "Uploaded By", key: "uploadedBy", width: 22 },
        { header: "Activity", key: "activity", width: 22 },
        ...contextCol,
        { header: "Audio Length", key: "audioLength", width: 14 },
        { header: "Total Words", key: "totalWords", width: 12 },
        { header: "Total WPM", key: "totalWpm", width: 10 },
        { header: "Science Words", key: "scienceWords", width: 14 },
        { header: "Science WPM", key: "scienceWpm", width: 12 },
        { header: "Social-Emotional Words", key: "socialWords", width: 22 },
        { header: "Social-Emotional WPM", key: "socialWpm", width: 20 },
        { header: "Literacy Words", key: "literacyWords", width: 14 },
        { header: "Literacy WPM", key: "literacyWpm", width: 12 },
        { header: "Language Words", key: "languageWords", width: 14 },
        { header: "Language WPM", key: "languageWpm", width: 12 },
        ...LAYER1_COLUMNS,
        { header: "Comments", key: "comments", width: 40 },
    ];

    const transcriptsSheet = wb.addWorksheet("Transcripts");
    transcriptsSheet.columns = [
        { header: "Recording #", key: "recordingNumber", width: 13 },
        { header: "Date", key: "date", width: 12 },
        { header: "Uploaded By", key: "uploadedBy", width: 22 },
        { header: "Activity", key: "activity", width: 22 },
        ...contextCol,
        { header: "Turn #", key: "turnNumber", width: 10 },
        { header: "Start Time", key: "startTime", width: 12 },
        { header: "End Time", key: "endTime", width: 12 },
        { header: "Speaker", key: "speaker", width: 12 },
        { header: "Transcript", key: "transcript", width: 80 },
        { header: "Comments", key: "comments", width: 40 },
    ];

    const list = recordings || [];
    for (let idx = 0; idx < list.length; idx += 1) {
        const rec = list[idx];
        const recordingNumber = idx + 1;
        const dateVal = parseDate(rec?.date);
        const audioLength = formatAudioLengthMaybe(rec?.durationSeconds);
        const cat = rec?.categoryWordCount || {};
        const wpm = rec?.categoryWPM || {};
        const comments = commentText(rec);
        const contextCell = includeActivityContext
            ? { activityContext: rec?.activityContext || "" }
            : {};

        recordingsSheet.addRow({
            recordingNumber,
            date: dateVal,
            uploadedBy: rec?.uploadedBy || "",
            activity: rec?.activity || "",
            ...contextCell,
            audioLength,
            totalWords: numeric(rec?.wordCount),
            totalWpm: numeric(rec?.wordsPerMinute),
            scienceWords: numeric(cat?.science),
            scienceWpm: numeric(wpm?.science),
            socialWords: numeric(cat?.social),
            socialWpm: numeric(wpm?.social),
            literacyWords: numeric(cat?.literature),
            literacyWpm: numeric(wpm?.literature),
            languageWords: numeric(cat?.language),
            languageWpm: numeric(wpm?.language),
            ...layer1Cells(rec),
            comments,
        });

        const turns = timedTurnsOf(rec);
        if (turns.length > 0) {
            for (let t = 0; t < turns.length; t += 1) {
                const seg = turns[t];
                const row = transcriptsSheet.addRow({
                    recordingNumber,
                    date: dateVal,
                    uploadedBy: rec?.uploadedBy || "",
                    activity: rec?.activity || "",
                    ...contextCell,
                    turnNumber: t + 1,
                    startTime: formatTurnTime(seg.start),
                    endTime: formatTurnTime(seg.end),
                    speaker: speakerLabel(seg.speaker),
                    transcript: seg.text,
                    comments: t === 0 ? comments : "",
                });
                row.getCell("transcript").alignment = { wrapText: true, vertical: "top" };
            }
        } else {
            const plain = String(rec?.transcript || "");
            const row = transcriptsSheet.addRow({
                recordingNumber,
                date: dateVal,
                uploadedBy: rec?.uploadedBy || "",
                activity: rec?.activity || "",
                ...contextCell,
                turnNumber: plain.trim() ? 1 : "",
                startTime: "",
                endTime: "",
                speaker: "",
                transcript: plain,
                comments,
            });
            row.getCell("transcript").alignment = { wrapText: true, vertical: "top" };
        }
    }

    [recordingsSheet, transcriptsSheet].forEach((sheet) => {
        sheet.getColumn("date").numFmt = "mm/dd/yyyy";
        styleHeaderRow(sheet);
        sheet.views = [{ state: "frozen", ySplit: 1 }];
    });
}

// ─── shared helpers ──────────────────────────────────────────────────
function timedTurnsOf(rec) {
    if (!Array.isArray(rec?.timedSegments)) return [];
    const turns = [];
    for (const seg of rec.timedSegments) {
        if (!seg) continue;
        const text = String(seg.text || "").trim();
        if (!text) continue;
        turns.push({
            start: seg.start,
            end: seg.end,
            speaker: seg.speaker,
            text,
        });
    }
    return turns;
}

function formatTurnTime(seconds) {
    if (seconds == null || seconds === "") return "";
    const num = Number(seconds);
    if (!Number.isFinite(num) || num < 0) return "";
    return formatTranscriptClock(num);
}

function speakerLabel(speaker) {
    if (speaker === "child") return "Child";
    if (speaker === "adult") return "Adult";
    return "";
}

function commentText(rec) {
    return formatObservationCommentsCell(rec);
}

function parseDate(value) {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

function styleHeaderRow(sheet) {
    const header = sheet.getRow(1);
    header.font = { bold: true };
    header.alignment = { vertical: "middle" };
}

function numeric(value) {
    if (value == null) return "";
    if (typeof value !== "number" || !Number.isFinite(value)) return "";
    return value;
}

function formatAudioLengthMaybe(seconds) {
    if (typeof seconds !== "number" || !Number.isFinite(seconds)) return "";
    const total = Math.round(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
}
