import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
    activityBucket,
    alphabetVersusKnowledge,
    categorySeriesValue,
    filterByDateRange,
    talkByActivity,
    talkByContent,
    weightedPerMinute,
} from "../../src/lib/talkMetrics.js";

describe("activity buckets", () => {
    test("garden time is science and sensory", () => {
        assert.equal(activityBucket("Garden time", "school"), "Science and sensory");
    });

    test("music time is other", () => {
        assert.equal(activityBucket("Music time", "school"), "Other");
    });

    test("screen time stays its own bucket", () => {
        assert.equal(
            activityBucket("Screen time (e.g., movie/show, iPad/tablet/phone, video games)", "home"),
            "Screen time"
        );
    });

    test("ride-ons is structured or other", () => {
        assert.equal(activityBucket("Ride-ons", "home"), "Structured / other");
    });
});

describe("talk metrics aggregation", () => {
    test("empty buckets stay hidden and split why/how vs what/when/where rates", () => {
        const rows = talkByActivity([
            {
                activity: "Circle time",
                activityContext: "school",
                durationSeconds: 60,
                wordCount: 10,
                languageFeatures: {
                    uniqueWordCount: 4,
                    whyHowQuestionCount: 1,
                    whatWhenWhereQuestionCount: 3,
                    utteranceCount: 2,
                    meanUtteranceLength: 5,
                },
            },
        ], "school");
        assert.deepEqual(rows.map((row) => row.bucket), ["Circle and group"]);
        assert.equal(rows[0].whyHow, 1);
        assert.equal(rows[0].whatWhenWhere, 3);
    });

    test("talkByContent and categorySeriesValue separate whyHow and whatWhenWhere", () => {
        const row = {
            durationSeconds: 120,
            categoryWordCount: { science: 20 },
            categoryLanguageFeatures: {
                science: {
                    utteranceCount: 4,
                    uniqueWordCount: 10,
                    whyHowQuestionCount: 2,
                    whatWhenWhereQuestionCount: 6,
                    meanUtteranceLength: 5,
                },
            },
        };
        assert.equal(categorySeriesValue(row, "science", "whyHow"), 1);
        assert.equal(categorySeriesValue(row, "science", "whatWhenWhere"), 3);
        const content = talkByContent([row]);
        const science = content.find((c) => c.category === "science");
        assert.equal(science.whyHow, 1);
        assert.equal(science.whatWhenWhere, 3);
    });

    test("why/how rate weights a short clip against a long one", () => {
        const rate = weightedPerMinute([
            { durationSeconds: 120, languageFeatures: { whyHowQuestionCount: 4 } },
            { durationSeconds: 600, languageFeatures: { whyHowQuestionCount: 0 } },
        ], (row) => row.languageFeatures.whyHowQuestionCount);
        assert.equal(Math.round(rate * 1000) / 1000, Math.round((4 / 12) * 1000) / 1000);
    });

    test("alphabet comparison waits for three instructional recordings", () => {
        const instructional = (activity) => ({ activity, activityContext: "school" });
        assert.equal(alphabetVersusKnowledge([
            instructional("Alphabet practice"),
            instructional("Science experiments"),
        ]), null);
        const shown = alphabetVersusKnowledge([
            instructional("Alphabet practice"),
            instructional("Science experiments"),
            instructional("Story time / read aloud"),
        ]);
        assert.equal(shown.instructional, 3);
        assert.equal(Math.round(shown.alphabetShare * 100), 33);
    });

    test("date range keeps recordings on the boundary dates", () => {
        const rows = filterByDateRange([
            { date: "2026-03-01" },
            { date: "2026-03-15" },
            { date: "2026-04-01" },
        ], "2026-03-01", "2026-03-31");
        assert.equal(rows.length, 2);
    });
});
