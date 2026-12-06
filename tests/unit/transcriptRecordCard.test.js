import { test, describe } from "node:test";
import assert from "node:assert/strict";

// Test harness: render the component to static markup via
// `react-dom/server`, then assert against the resulting HTML string.
// Same pattern used by `classroomExcel.test.js` and the view-mode
// hook tests — no jsdom required.
const React = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const TranscriptRecordCard = (
    await import("../../src/components/TranscriptRecordCard.jsx")
).default;

function render(props) {
    return renderToStaticMarkup(
        React.createElement(TranscriptRecordCard, props)
    );
}

const BASE_PROPS = {
    id: "rec-1",
    date: "2026-04-12T14:32:00.000Z",
    transcript: "Hello world, let us look at the dinosaur fossil.",
};

describe("TranscriptRecordCard — required fields", () => {
    test("renders the date with month-day-year and hour-minute parts", () => {
        const html = render(BASE_PROPS);
        // Locale-formatted: "April 12, 2026" + a time component. We don't
        // pin the exact time string to avoid timezone fragility — the
        // year + month label uniquely identifies the date format applied.
        assert.match(html, /April/);
        assert.match(html, /2026/);
        assert.match(html, /12,/);
    });

    test("renders the transcript text inside the bounded scroll container", () => {
        const html = render(BASE_PROPS);
        assert.match(html, /dinosaur fossil/);
        // Existing scroll-clamp recipe.
        assert.match(html, /max-h-64/);
        assert.match(html, /overflow-y-auto/);
    });

    test("collapses the transcript behind a details/summary control by default", () => {
        const html = render(BASE_PROPS);
        assert.match(html, /<details/);
        assert.doesNotMatch(html, /<details[^>]*\sopen[\s>=]/);
        assert.match(html, /<summary/);
        assert.match(html, /Click to expand transcript/);
        assert.match(html, /Click to collapse/);
        // Body text stays in the markup so expanding needs no extra fetch.
        assert.match(html, /dinosaur fossil/);
    });

    test("falls back to em-dash when date is missing or unparsable", () => {
        const html = render({ ...BASE_PROPS, date: "not-a-date" });
        assert.match(html, /—/);
    });
});

describe("TranscriptRecordCard — Delete button visibility", () => {
    test("does NOT render Delete when onDelete is undefined", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /aria-label="Delete transcript"/);
        assert.doesNotMatch(html, /Delete transcript/);
    });

    test("does NOT render Delete when onDelete is null", () => {
        const html = render({ ...BASE_PROPS, onDelete: null });
        assert.doesNotMatch(html, /aria-label="Delete transcript"/);
    });

    test("renders Delete when onDelete is a function", () => {
        const html = render({ ...BASE_PROPS, onDelete: () => {} });
        assert.match(html, /aria-label="Delete transcript"/);
        // The lucide Trash2 icon is rendered as an inline SVG.
        assert.match(html, /<svg/);
    });
});

describe("TranscriptRecordCard — activity badge", () => {
    test("renders the activity name when provided", () => {
        const html = render({ ...BASE_PROPS, activity: "Circle time" });
        assert.match(html, /Circle time/);
        assert.match(html, /badge-primary/);
    });

    test("uses the home tooltip when activityContext is 'home'", () => {
        const html = render({
            ...BASE_PROPS,
            activity: "Reading",
            activityContext: "home",
        });
        assert.match(html, /Activity recorded at home/);
    });

    test("uses the school tooltip when activityContext is 'school' (default)", () => {
        const html = render({
            ...BASE_PROPS,
            activity: "Reading",
            activityContext: "school",
        });
        assert.match(html, /Activity recorded at school/);
    });

    test("does not render an activity badge when activity is missing", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /badge-primary/);
    });
});

describe("TranscriptRecordCard — attribution badge (classroom use-case)", () => {
    test("renders the attribution string when provided", () => {
        const html = render({
            ...BASE_PROPS,
            attribution: "Recorded for: Alice",
        });
        assert.match(html, /Recorded for: Alice/);
        assert.match(html, /badge-ghost/);
    });

    test("omits the attribution badge when not provided", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /Recorded for/);
    });
});

describe("TranscriptRecordCard — location badge", () => {
    test("renders the location when provided", () => {
        const html = render({ ...BASE_PROPS, location: "Kitchen" });
        assert.match(html, /Kitchen/);
        assert.match(html, /Recording location/);
    });

    test("omits the location badge when not provided", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /Recording location/);
    });
});

describe("TranscriptRecordCard — duration + WPM line", () => {
    test("renders duration in min/sec when durationSeconds is provided", () => {
        const html = render({ ...BASE_PROPS, durationSeconds: 125 });
        assert.match(html, /2 min/);
        assert.match(html, /5 sec/);
    });

    test("renders total word count when wordCount is provided", () => {
        const html = render({ ...BASE_PROPS, wordCount: 120 });
        assert.match(html, /120 words/);
    });

    test("renders total WPM when wordsPerMinute is provided", () => {
        const html = render({ ...BASE_PROPS, wordsPerMinute: 57.6 });
        assert.match(html, /57\.6 WPM/);
        assert.match(html, /badge-primary/);
    });

    test("renders WPM: N/A fallback when wordsPerMinute is missing", () => {
        const html = render(BASE_PROPS);
        assert.match(html, /WPM: N\/A/);
    });

    test("renders the compact per-category WPM line when categoryWPM is provided", () => {
        const html = render({
            ...BASE_PROPS,
            categoryWPM: { science: 12, social: 8, literature: 4, language: 30 },
        });
        assert.match(html, /Sci 12/);
        assert.match(html, /Soc 8/);
        assert.match(html, /Lit 4/);
        assert.match(html, /Lang 30/);
    });
});

describe("TranscriptRecordCard — per-category word-count badges", () => {
    const fullCount = {
        science: 26,
        social: 17,
        literature: 9,
        language: 68,
    };

    test("renders all four colored badges when categoryWordCount is fully populated", () => {
        const html = render({
            ...BASE_PROPS,
            categoryWordCount: fullCount,
            categoryWPM: { science: 12, social: 8, literature: 4, language: 30 },
        });
        assert.match(html, /data-testid="category-badge-science"/);
        assert.match(html, /data-testid="category-badge-social"/);
        assert.match(html, /data-testid="category-badge-literature"/);
        assert.match(html, /data-testid="category-badge-language"/);
        assert.match(html, /Science: 26 words/);
        assert.match(html, /Social: 17 words/);
        assert.match(html, /Literature: 9 words/);
        assert.match(html, /Language: 68 words/);
        // WPM annotation appears next to each category.
        assert.match(html, /Science: 26 words \(12 WPM\)/);
    });

    test("renders only the populated categories when partial", () => {
        const html = render({
            ...BASE_PROPS,
            categoryWordCount: { science: 26, language: 68 },
        });
        assert.match(html, /Science: 26 words/);
        assert.match(html, /Language: 68 words/);
        assert.doesNotMatch(html, /Social: /);
        assert.doesNotMatch(html, /Literature: /);
    });

    test("uses singular 'word' when the count is exactly 1", () => {
        const html = render({
            ...BASE_PROPS,
            categoryWordCount: { science: 1 },
        });
        assert.match(html, /Science: 1 word\b/);
        assert.doesNotMatch(html, /Science: 1 words/);
    });

    test("omits the badge row entirely when categoryWordCount is missing", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /data-testid="category-badge-/);
    });
});

describe("TranscriptRecordCard — mobile-friendly layout", () => {
    test("keeps the delete control on the header row and lets badges wrap", () => {
        const html = render({
            ...BASE_PROPS,
            activity: "Very long circle time activity label",
            onDelete: () => {},
            categoryWordCount: { science: 26, social: 17, literature: 9, language: 68 },
        });
        assert.match(html, /flex items-start gap-2 min-w-0/);
        assert.match(html, /flex-1 min-w-0/);
        assert.match(html, /flex flex-wrap items-center gap-1.5/);
        assert.match(html, /break-words/);
        assert.match(html, /min-h-11/);
        assert.match(html, /min-w-11/);
        assert.match(html, /shrink-0/);
        assert.doesNotMatch(html, /w-\[320px\]/);
        assert.doesNotMatch(html, /self-end/);
    });

    test("card root does not force a fixed viewport width", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /min-w-\[|w-screen/);
    });
});

describe("TranscriptRecordCard — comments and hide", () => {
    test("does not render Comments or Hide Observation without handlers", () => {
        const html = render(BASE_PROPS);
        assert.doesNotMatch(html, /Comments/);
        assert.doesNotMatch(html, /Hide Observation/);
    });

    test("renders a comment count and keeps comment text off the card", () => {
        const html = render({
            ...BASE_PROPS,
            onSaveNote: () => {},
            observationComments: [
                { text: "Check the fossil table.", authorName: "Riley", createdAt: "2026-04-12T15:00:00.000Z" },
            ],
        });
        assert.match(html, /Comments \(1\)/);
        assert.doesNotMatch(html, /Check the fossil table/);
    });

    test("popup lists author, time, and text oldest first", () => {
        const html = render({
            ...BASE_PROPS,
            onSaveNote: () => {},
            initialCommentsOpen: true,
            observationComments: [
                { text: "Second", authorName: "Ada", createdAt: "2026-04-13T15:00:00.000Z" },
                { text: "First look", authorName: "Riley", createdAt: "2026-04-12T15:00:00.000Z" },
            ],
        });
        assert.match(html, /No comments yet|First look/);
        assert.match(html, /Riley/);
        assert.match(html, /Ada/);
        const first = html.indexOf("First look");
        const second = html.indexOf("Second");
        assert.ok(first !== -1 && second !== -1 && first < second);
        assert.match(html, /aria-label="Comment"/);
    });

    test("preview disables the composer", () => {
        const html = render({
            ...BASE_PROPS,
            onSaveNote: () => {},
            initialCommentsOpen: true,
            isPreviewing: true,
        });
        assert.match(html, /No comments yet/);
        assert.match(html, /disabled/);
    });

    test("renders Hide Observation only when canHide is true", () => {
        const hiddenHtml = render({
            ...BASE_PROPS,
            canHide: true,
            hidden: true,
            onToggleHidden: () => {},
        });
        assert.match(hiddenHtml, /Hide Observation/);
        assert.match(hiddenHtml, />Hidden</);

        const noHide = render({
            ...BASE_PROPS,
            canHide: false,
            onSaveNote: () => {},
        });
        assert.doesNotMatch(noHide, /Hide Observation/);
    });

});

describe("TranscriptRecordCard — RAG highlighting", () => {
    test("highlights RAG spans without a per-transcript color legend", () => {
        const ragSegments = [
            {
                text: "dinosaur",
                category: "science",
                startIndex: BASE_PROPS.transcript.indexOf("dinosaur"),
                endIndex:
                    BASE_PROPS.transcript.indexOf("dinosaur") + "dinosaur".length,
            },
        ];
        const html = render({ ...BASE_PROPS, ragSegments });
        assert.doesNotMatch(html, /w-3 h-3 rounded/);
        assert.match(html, /bg-blue-100/);
    });

    test("falls back to plain transcript when ragSegments is undefined and the keyword fallback finds nothing", () => {
        const html = render({
            ...BASE_PROPS,
            transcript: "qqqqqqqqqqqq", // no keyword match
        });
        // No legend.
        assert.doesNotMatch(html, /Science skills/);
        // Plain text body.
        assert.match(html, /qqqqqqqqqqqq/);
    });

    test("falls back to plain transcript when ragSegments is an empty array AND no keywords match", () => {
        const html = render({
            ...BASE_PROPS,
            transcript: "zzzzzz",
            ragSegments: [],
        });
        assert.doesNotMatch(html, /Science skills/);
        assert.match(html, /zzzzzz/);
    });
});

describe("TranscriptRecordCard — language feature strip", () => {
    test("shows separate why/how and what/when/where counts and keeps More detail closed", () => {
        const html = render({
            ...BASE_PROPS,
            languageFeatures: {
                uniqueWordCount: 12,
                whyHowQuestionCount: 2,
                whatWhenWhereQuestionCount: 3,
                whQuestionCount: 5,
                utteranceCount: 4,
                meanUtteranceLength: 6.5,
                varietyRatio: 0.42,
                conjunctionCount: 2,
                rareWordCount: 5,
                genericPhraseCount: 1,
            },
        });
        assert.match(html, /12 different words/);
        assert.match(html, /2 why\/how questions/);
        assert.match(html, /3 what\/when\/where questions/);
        assert.match(html, /4 ideas/);
        assert.match(html, /6.5 words per idea/);
        assert.match(html, /More detail/);
        assert.match(html, /flex-wrap/);
        assert.doesNotMatch(html, /<details[^>]*\sopen/);
    });

    test("says language extras are unavailable when the payload is missing", () => {
        const html = render(BASE_PROPS);
        assert.match(html, /Language extras not available/);
    });

    test("keeps the strip and hides the transcript body", () => {
        const html = render({
            ...BASE_PROPS,
            hideTranscript: true,
            languageFeatures: {
                uniqueWordCount: 2,
                whyHowQuestionCount: 1,
                whatWhenWhereQuestionCount: 0,
                utteranceCount: 1,
                meanUtteranceLength: 4,
            },
        });
        assert.match(html, /2 different words/);
        assert.match(html, /1 why\/how question/);
        assert.match(html, /0 what\/when\/where questions/);
        assert.doesNotMatch(html, /dinosaur fossil/);
        assert.doesNotMatch(html, /Click to expand transcript/);
    });

    test("renders Adult and Child speaker badges when timedSegments include speakers", () => {
        const html = render({
            ...BASE_PROPS,
            timedSegments: [
                { start: 0, end: 1.2, text: "What color is that?", speaker: "adult" },
                { start: 1.4, end: 2.1, text: "Blue truck!", speaker: "child" },
            ],
        });
        assert.match(html, /data-testid="speaker-badge-adult"/);
        assert.match(html, /data-testid="speaker-badge-child"/);
        assert.match(html, /What color is that\?/);
        assert.match(html, /Blue truck!/);
    });

    test("highlights RAG spans only on adult turns and never on child turns", () => {
        const adultTranscript = "Let us observe the dinosaur fossil.";
        const html = render({
            ...BASE_PROPS,
            transcript: adultTranscript,
            timedSegments: [
                { start: 0, end: 1.5, text: "Let us observe the dinosaur fossil.", speaker: "adult" },
                { start: 1.6, end: 2.4, text: "Observe the dinosaur!", speaker: "child" },
            ],
            ragSegments: [
                {
                    text: "observe the dinosaur",
                    category: "science",
                    startIndex: adultTranscript.indexOf("observe the dinosaur"),
                    endIndex:
                        adultTranscript.indexOf("observe the dinosaur") +
                        "observe the dinosaur".length,
                },
            ],
        });
        const highlightMatches = html.match(/title="Science skills"/g) || [];
        assert.equal(highlightMatches.length, 1);
        assert.match(html, /Observe the dinosaur!/);
    });
});
