import { test } from "node:test";
import assert from "node:assert/strict";
import {
    formatTranscriptClock,
    formatDurationMinSec,
    formatExportTranscript,
    hasTranscriptContent,
} from "../../src/utils/timedSegments.js";

test("formatTranscriptClock prints minutes and seconds and rolls over 59.96s cleanly", () => {
    assert.equal(formatTranscriptClock(6.078), "0:06.1");
    assert.equal(formatTranscriptClock(65.24), "1:05.2");
    assert.equal(formatTranscriptClock(59.96), "1:00.0");
    assert.equal(formatTranscriptClock(0), "0:00.0");
});

test("formatDurationMinSec rounds total seconds first so 59.6s becomes 1 min 0 sec", () => {
    assert.equal(formatDurationMinSec(59.6), "1 min 0 sec");
    assert.equal(formatDurationMinSec(125), "2 min 5 sec");
    assert.equal(formatDurationMinSec(null), "—");
});

test("hasTranscriptContent returns true for child-only recordings with timedSegments", () => {
    assert.equal(hasTranscriptContent({ transcript: "", timedSegments: [] }), false);
    assert.equal(hasTranscriptContent({ transcript: "Hello" }), true);
    assert.equal(
        hasTranscriptContent({
            transcript: "",
            timedSegments: [{ start: 0, end: 1.2, text: "Blue truck!", speaker: "child" }],
        }),
        true
    );
});

test("formatExportTranscript preserves legacy plain transcripts, formats speaker turns, and dedupes child markers", () => {
    assert.equal(formatExportTranscript({ transcript: "Plain legacy text" }), "Plain legacy text");
    assert.equal(
        formatExportTranscript({
            transcript: "Look at the blocks. Good job!",
            timedSegments: [
                { start: 0, end: 1, text: "Look at the blocks.", speaker: "adult" },
                { start: 1.2, end: 2, text: "Big tower!", speaker: "child" },
                { start: 2.2, end: 3, text: "Good job!", speaker: "adult" },
            ],
        }),
        "Adult: Look at the blocks.\nChild: Big tower!\nAdult: Good job!"
    );
    assert.equal(
        formatExportTranscript({
            transcript: "Hello",
            timedSegments: [
                { start: 0, end: 1, text: "<CHILD SPEECH>", speaker: "child" },
                { start: 1, end: 2, text: "<CHILD SPEECH>", speaker: "child" },
                { start: 2, end: 3, text: "Hello", speaker: "adult" },
            ],
        }),
        "Child: <CHILD SPEECH>\nAdult: Hello"
    );
});
