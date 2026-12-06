import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
    buildClassroomWorkbook,
    buildTranscriptsWorkbook,
} from "../../src/utils/classroomExcel.js";

const FIXTURE_RECORDINGS = [
    {
        id: "rec-1",
        date: "2026-03-15T12:00:00.000Z",
        uploadedBy: "Alice Admin",
        activity: "Circle time",
        durationSeconds: 125,
        transcript: "Hello world. Look at the dinosaur fossil.",
        timedSegments: [
            { start: 0.5, end: 3.2, text: "Hello world. Look at the dinosaur fossil.", speaker: "adult" },
            { start: 3.4, end: 5.1, text: "Whoa big dinosaur!", speaker: "child" },
            { start: 5.5, end: 8.9, text: "Why do you think it has big teeth?", speaker: "adult" },
        ],
        wordCount: 120,
        wordsPerMinute: 57.6,
        categoryWPM: {
            science: 12.5,
            social: 8,
            literature: 4.2,
            language: 32.9,
        },
        categoryWordCount: {
            science: 26,
            social: 17,
            literature: 9,
            language: 68,
        },
        languageFeatures: {
            uniqueWordCount: 42,
            varietyRatio: 0.35,
            whyHowQuestionCount: 2,
            whatWhenWhereQuestionCount: 5,
            utteranceCount: 12,
            meanUtteranceLength: 10,
            conjunctionCount: 6,
            rareWordCount: 14,
            genericPhraseCount: 1,
        },
        observationComments: [
            {
                text: "Circle time felt lively.",
                authorName: "Riley",
                createdAt: "2026-03-15T15:00:00.000Z",
            },
            {
                text: "Agreed on the fossil table.",
                authorName: "Ada",
                createdAt: "2026-03-15T16:00:00.000Z",
            },
        ],
    },
    {
        id: "rec-2",
        date: "2026-03-10T09:00:00.000Z",
        uploadedBy: "Bob Teacher",
        activity: null,
        durationSeconds: null,
        transcript: "",
        wordCount: null,
        wordsPerMinute: null,
        // categoryWPM / categoryWordCount / timedSegments intentionally missing.
    },
];

describe("buildClassroomWorkbook", () => {
    test("returns a workbook with exactly two named sheets", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const names = wb.worksheets.map((ws) => ws.name);
        assert.deepEqual(names, ["Recordings", "Transcripts"]);
    });

    test("Recordings sheet column order includes split Why/How and What/When/Where columns", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const sheet = wb.getWorksheet("Recordings");
        const headers = sheet.getRow(1).values.slice(1);
        assert.deepEqual(headers, [
            "Recording #",
            "Date",
            "Uploaded By",
            "Activity",
            "Audio Length",
            "Total Words",
            "Total WPM",
            "Science Words",
            "Science WPM",
            "Social-Emotional Words",
            "Social-Emotional WPM",
            "Literacy Words",
            "Literacy WPM",
            "Language Words",
            "Language WPM",
            "Different Words",
            "Word Variety (%)",
            "Why/How Questions",
            "What/When/Where Questions",
            "Ideas (Utterances)",
            "Words per Idea",
            "Connecting Words",
            "Content Words",
            "Big-Idea Phrases",
            "Activity Bucket",
            "Comments",
        ]);
    });

    test("Transcripts sheet column order has separate Recording #, Turn #, Start Time, End Time, Speaker, Transcript cells", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const sheet = wb.getWorksheet("Transcripts");
        const headers = sheet.getRow(1).values.slice(1);
        assert.deepEqual(headers, [
            "Recording #",
            "Date",
            "Uploaded By",
            "Activity",
            "Turn #",
            "Start Time",
            "End Time",
            "Speaker",
            "Transcript",
            "Comments",
        ]);
    });

    test("Recordings has 1 row per recording while Transcripts has 1 row per turn", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        assert.equal(wb.getWorksheet("Recordings").rowCount, 1 + 2);
        // rec-1 has 3 timed turns + rec-2 fallback has 1 row = 4 data rows (+1 header = 5)
        assert.equal(wb.getWorksheet("Transcripts").rowCount, 1 + 3 + 1);
    });

    test("each turn, start time, end time, and speaker is saved in its own separate cell", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const sheet = wb.getWorksheet("Transcripts");

        const r2 = sheet.getRow(2);
        assert.equal(r2.getCell("recordingNumber").value, 1);
        assert.equal(r2.getCell("turnNumber").value, 1);
        assert.equal(r2.getCell("startTime").value, "0:00.5");
        assert.equal(r2.getCell("endTime").value, "0:03.2");
        assert.equal(r2.getCell("speaker").value, "Adult");
        assert.equal(r2.getCell("transcript").value, "Hello world. Look at the dinosaur fossil.");
        assert.match(r2.getCell("comments").value, /Riley/);

        const r3 = sheet.getRow(3);
        assert.equal(r3.getCell("recordingNumber").value, 1);
        assert.equal(r3.getCell("turnNumber").value, 2);
        assert.equal(r3.getCell("startTime").value, "0:03.4");
        assert.equal(r3.getCell("endTime").value, "0:05.1");
        assert.equal(r3.getCell("speaker").value, "Child");
        assert.equal(r3.getCell("transcript").value, "Whoa big dinosaur!");
        // Comments appear only on turn 1 so they are not duplicated per turn.
        assert.equal(r3.getCell("comments").value, "");

        const r4 = sheet.getRow(4);
        assert.equal(r4.getCell("recordingNumber").value, 1);
        assert.equal(r4.getCell("turnNumber").value, 3);
        assert.equal(r4.getCell("startTime").value, "0:05.5");
        assert.equal(r4.getCell("endTime").value, "0:08.9");
        assert.equal(r4.getCell("speaker").value, "Adult");
        assert.equal(r4.getCell("transcript").value, "Why do you think it has big teeth?");

        // Recording 2 has no timedSegments and empty transcript.
        const r5 = sheet.getRow(5);
        assert.equal(r5.getCell("recordingNumber").value, 2);
        assert.equal(r5.getCell("turnNumber").value, "");
        assert.equal(r5.getCell("startTime").value, "");
        assert.equal(r5.getCell("endTime").value, "");
        assert.equal(r5.getCell("speaker").value, "");
        assert.equal(r5.getCell("transcript").value, "");
    });

    test("legacy recording without timedSegments falls back to one row with plain transcript", () => {
        const wb = buildClassroomWorkbook("Room", [
            {
                date: "2026-03-15T12:00:00.000Z",
                uploadedBy: "Alex",
                activity: "Lunch",
                transcript: "Plain legacy transcript.",
            },
        ]);
        const sheet = wb.getWorksheet("Transcripts");
        assert.equal(sheet.rowCount, 2);
        const r2 = sheet.getRow(2);
        assert.equal(r2.getCell("recordingNumber").value, 1);
        assert.equal(r2.getCell("turnNumber").value, 1);
        assert.equal(r2.getCell("startTime").value, "");
        assert.equal(r2.getCell("endTime").value, "");
        assert.equal(r2.getCell("speaker").value, "");
        assert.equal(r2.getCell("transcript").value, "Plain legacy transcript.");
    });

    test("Date cells are real Date objects formatted mm/dd/yyyy", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const sheet = wb.getWorksheet("Recordings");
        const dateCell = sheet.getRow(2).getCell("date");
        assert.ok(dateCell.value instanceof Date);
        assert.equal(dateCell.value.toISOString(), "2026-03-15T12:00:00.000Z");
        assert.equal(sheet.getColumn("date").numFmt, "mm/dd/yyyy");
    });

    test("per-category Words, WPM, and split question counts populate correctly", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const row = wb.getWorksheet("Recordings").getRow(2);
        assert.equal(row.getCell("scienceWords").value, 26);
        assert.equal(row.getCell("socialWords").value, 17);
        assert.equal(row.getCell("literacyWords").value, 9);
        assert.equal(row.getCell("languageWords").value, 68);
        assert.equal(row.getCell("scienceWpm").value, 12.5);
        assert.equal(row.getCell("socialWpm").value, 8);
        assert.equal(row.getCell("whyHow").value, 2);
        assert.equal(row.getCell("whatWhenWhere").value, 5);
    });

    test("missing metrics leave cells blank instead of NaN", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const row = wb.getWorksheet("Recordings").getRow(3);
        for (const key of [
            "totalWords", "totalWpm", "scienceWords", "scienceWpm",
            "socialWords", "socialWpm", "literacyWords", "literacyWpm",
            "languageWords", "languageWpm", "whyHow", "whatWhenWhere",
        ]) {
            const v = row.getCell(key).value;
            assert.ok(v === "" || v === null, `${key} should be blank, got ${v}`);
        }
    });

    test("audio length renders as m:ss derived from durationSeconds", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const sheet = wb.getWorksheet("Recordings");
        assert.equal(sheet.getRow(2).getCell("audioLength").value, "2:05");
        assert.equal(sheet.getRow(3).getCell("audioLength").value, "");
    });

    test("a legacy note is exported as the first comment", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", [
            {
                date: "2026-03-15T12:00:00.000Z",
                observationNote: {
                    text: "Old note",
                    authorName: "Riley",
                    updatedAt: "2026-03-15T15:00:00.000Z",
                },
            },
        ]);
        const value = wb.getWorksheet("Transcripts").getRow(2).getCell("comments").value;
        assert.match(value, /Riley/);
        assert.match(value, /Old note/);
    });

    test("handles an empty recordings array gracefully", async () => {
        const wb = buildClassroomWorkbook("Empty Room", []);
        assert.equal(wb.getWorksheet("Recordings").rowCount, 1);
        assert.equal(wb.getWorksheet("Transcripts").rowCount, 1);
    });

    test("workbook can be serialized to an XLSX buffer", async () => {
        const wb = buildClassroomWorkbook("Toddler Room", FIXTURE_RECORDINGS);
        const buf = await wb.xlsx.writeBuffer();
        assert.ok(buf.byteLength > 0);
        const view = new Uint8Array(buf);
        assert.equal(view[0], 0x50);
        assert.equal(view[1], 0x4b);
    });
});

describe("buildTranscriptsWorkbook (Teacher Profile with Activity Context)", () => {
    const TEACHER_FIXTURE = [
        {
            date: "2026-04-12T14:32:00.000Z",
            uploadedBy: "Alice Teacher",
            activity: "Circle time",
            activityContext: "school",
            durationSeconds: 305,
            transcript: "What color is it? Why is it blue?",
            timedSegments: [
                { start: 0, end: 2.0, text: "What color is it?", speaker: "adult" },
                { start: 2.3, end: 3.1, text: "Blue!", speaker: "child" },
                { start: 3.4, end: 5.2, text: "Why is it blue?", speaker: "adult" },
            ],
            wordCount: 220,
            wordsPerMinute: 43.3,
            languageFeatures: {
                uniqueWordCount: 15,
                varietyRatio: 0.5,
                whyHowQuestionCount: 1,
                whatWhenWhereQuestionCount: 1,
                utteranceCount: 2,
                meanUtteranceLength: 4.5,
                conjunctionCount: 0,
                rareWordCount: 2,
                genericPhraseCount: 0,
            },
        },
    ];

    test("produces two sheets with Activity Context column and per-turn Transcripts rows", () => {
        const wb = buildTranscriptsWorkbook("Alice", TEACHER_FIXTURE, {
            includeActivityContext: true,
        });
        assert.deepEqual(wb.worksheets.map((ws) => ws.name), ["Recordings", "Transcripts"]);

        const recSheet = wb.getWorksheet("Recordings");
        assert.equal(recSheet.rowCount, 2);
        assert.equal(recSheet.getRow(2).getCell("activityContext").value, "school");
        assert.equal(recSheet.getRow(2).getCell("whyHow").value, 1);
        assert.equal(recSheet.getRow(2).getCell("whatWhenWhere").value, 1);
        assert.deepEqual(recSheet.views, [{ state: "frozen", ySplit: 1 }]);

        const trSheet = wb.getWorksheet("Transcripts");
        assert.equal(trSheet.rowCount, 1 + 3);
        assert.equal(trSheet.getRow(2).getCell("activityContext").value, "school");
        assert.equal(trSheet.getRow(2).getCell("startTime").value, "0:00.0");
        assert.equal(trSheet.getRow(2).getCell("endTime").value, "0:02.0");
        assert.equal(trSheet.getRow(2).getCell("speaker").value, "Adult");
        assert.equal(trSheet.getRow(2).getCell("transcript").value, "What color is it?");
        assert.equal(trSheet.getRow(3).getCell("speaker").value, "Child");
        assert.equal(trSheet.getRow(3).getCell("transcript").value, "Blue!");
        assert.equal(trSheet.getRow(4).getCell("turnNumber").value, 3);
        assert.deepEqual(trSheet.views, [{ state: "frozen", ySplit: 1 }]);
    });
});
