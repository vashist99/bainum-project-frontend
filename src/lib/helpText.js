/**
 * Central copy for contextual "i" info tips, distilled from the User Manual
 * (docs/stakeholder-deliverables-v2/src/user-manual.md). Components render
 * this text through <InfoTip> — update wording here, never inline in JSX.
 *
 * Keys are namespaced: `nav.*` sidebar items, `page.*` page headers,
 * `control.*` key actions/panels.
 */
export const HELP_TEXT = Object.freeze({
    // --- Sidebar navigation ---
    "nav.dashboard":
        "Your landing page. Shows quick actions and cards for every classroom you can open.",
    "nav.people":
        "Directory of the people on the platform: teachers and coaches.",
    "nav.teachers":
        "Teachers you can work with. Administrators manage the full directory; coaches see only the teachers they supervise and can invite up to 20.",
    "nav.home":
        "The home recordings of every child you supervise. Open a child to see their profile and home talk data. Classroom talk lives on the classroom homepage.",
    "nav.coaches":
        "Coach accounts. Coaches register themselves; assign each coach the teachers they oversee and control their classroom data access, including admin-gated transcripts.",
    "nav.schools":
        "Organizational sites. Teachers and children carry a school affiliation used for filtering and classroom enrollment rules.",
    "nav.classrooms":
        "All classrooms. Open one to see its homepage: roster, parents, transcripts, and cohort stats.",
    "nav.homeRecording":
        "Record or upload home audio for your child. Choose a location and activity, then review the transcript when it is ready.",
    "nav.myChildData":
        "Your child's home talk only: developmental charts, transcripts (newest first), and recording history.",
    "nav.myProfile":
        "Your teacher profile with your assessments and transcript cards.",
    "nav.settings":
        "Account preferences, including the voice wake feature and other options.",
    "nav.about":
        "A picture of who can look at classroom and home talk. Opens on your role; you can switch to any other person. Anyone with the link can open this page.",

    // --- Page headers ---
    "page.classrooms":
        "All classrooms across every center. Cards are titled by the lead teacher; open a classroom to manage its roster or review its talk data.",
    "page.teachers":
        "Teacher directory. Add teachers, send invitations, filter by school, and open a teacher to edit their profile.",
    "page.teachersCoach":
        "Teachers you supervise. Invite a teacher by email (up to 20 assigned plus pending). You cannot add, edit, or delete teacher profiles.",
    "page.coaches":
        "Coaches join the platform on their own — no invitation needed. Assign each coach the teachers they oversee; classroom and home charts open automatically, and transcript access is admin-gated.",
    "page.about":
        "Anyone with the link can open this page. Use View as to highlight one person on the picture.",

    // --- Key actions / panels ---
    "control.viewMode":
        "Switch between tile cards and a sortable table. In table view, click a column header to sort; your choice is remembered on this device.",
    "control.createClassroom":
        "Create a classroom. Administrators assign any lead teacher; a teacher who creates one becomes its lead automatically.",
    "control.recordActivity":
        "Record up to 60 minutes in the browser or upload an audio file. Pick a location and activity, then review and accept the transcript before it counts as a saved assessment.",
    "control.homeSharing":
        "Home charts open for classroom teachers and coaches automatically. Use Currently accessing to turn someone off. Transcript text stays admin-gated.",
    "control.homeTranscriptAccess":
        "Admin-only. A parent's grant shares visualizations only; enable this tier to also expose the child's home transcript text to that staff member.",
    "control.activityLog":
        "Admin-only feed of teacher and coach actions (sign-ins, recordings, transcript decisions, classroom and roster changes, access requests). Entries contain no transcript content and are kept for 90 days.",
    "control.termsAcceptance":
        "You must accept the Terms and Conditions to create an account. The account-deletion policy is shown up front: classroom data you produce stays on the platform even if you later delete your account.",
    "control.deleteAccount":
        "Permanently removes your profile and sign-in. Classroom recordings, transcripts, and talk analytics you produced are program records and remain on the platform, attributed to your name. This cannot be undone.",
    "control.transcriptPii":
        "Names and other identifiers (phones, emails, addresses) are replaced with labels like [PERSON] or [EMAIL] before you review the transcript. The original wording is not stored.",
    "control.currentlyAccessing":
        "Who can see these charts right now. Lead teachers switch classroom parents and coaches; parents switch home teachers and coaches. All administrators can view the page and are not listed by name. Turning charts back on resets transcript words.",
    "control.viewAs":
        "See the platform the way another role does — a general preview, not a specific person's account. Navigation and empty screens change; your sign-in and data access do not. Recording, uploading, and other writes stay off.",
    "control.viewAsBanner":
        "You are looking at a general preview of this role. Exit to return to your own navigation. Nothing you do here is saved as that role.",
    "control.takeNotes":
        "Add a comment on this recording. Anyone who can see the transcript can post. Comments show the author and time, and they cannot be edited or deleted. Comments are included when you download Excel.",
    "control.hideObservation":
        "Only the person who recorded this session can hide it. Hidden recordings disappear from everyone else's lists, charts, and Excel — including administrators.",
    "metric.dateRange":
        "Pick the dates you want. The chart, tables, and cards on this page all use those same dates.",
    "metric.chartType":
        "Dot Matrix and the dials show words per minute. Data Matrix is a line chart. You choose what the lines measure.",
    "metric.picker":
        "Choose what the lines measure. Words per minute is how much talk. The other choices show different words and questions.",
    "metric.dataMatrix":
        "Each line is one kind of talk: Science, Social, Language, or Literature. Each point is one recording. This describes the talk in the room, not a score for one child.",
    "metric.homeTrend":
        "Each week is home talk only. The lines are kinds of talk. This is a trend, not a red or green score.",
    "metric.dotMatrix":
        "Each month shows words per minute for the dates you picked.",
    "metric.dials":
        "The needle is words per minute for the dates you picked. The colors compare that number with other classrooms. Questions and different words do not use this dial.",
    "metric.contentBucket":
        "These rows are the kinds of talk in the recordings you picked. A higher number means more of that kind of talk.",
    "metric.talkByActivity":
        "Each recording already has an activity, like story time or lunch. This table groups those activities so you can compare them.",
    "metric.alphabetKnowledge":
        "This compares letter-and-sound recordings with recordings about books, writing, math, science, and pretend play. It only counts what you recorded.",
    "metric.storyTime":
        "These numbers come only from book and read-aloud recordings in the dates you picked.",
    "metric.everyday":
        "Meals, line-up, and care times can be short teaching moments. This compares those recordings with the rest of what you captured.",
    "metric.instructionalMix":
        "This shows how many recordings were lesson time and how many were meals, routines, or rest. It is about the recordings, not the whole day.",
    "metric.sessionStrip":
        "These numbers describe the words in this recording. They are not a grade.",
    "metric.differentWords":
        "How many different words were used. A lot of words with only a few different ones means the same words were repeated.",
    "metric.whyHow":
        "Questions that start with why, how, or how come. These invite explanations and longer answers. Yes or no questions are not counted. This is the whole recording.",
    "metric.whatWhenWhere":
        "Questions that start with what, when, where, who, or which. These ask about names, places, and facts. Yes or no questions are not counted. This is the whole recording.",
    "metric.ideas":
        "How many sentence-like pieces were in the recording.",
    "metric.wordsPerIdea":
        "About how many words were in each sentence.",
    "metric.wordVariety":
        "The share of words that were not repeats. A low percent means most words were said more than once.",
    "metric.connectingWords":
        "Words that join ideas, such as and, but, because, and if.",
    "metric.contentWords":
        "Less common words, not everyday words like the or said.",
    "metric.bigIdeaPhrases":
        "Talk about a kind of thing, such as “a ladybug is” or “triangles have.” This is a rough count.",
    "metric.coachScan":
        "For the dates you picked: how many recordings, how often why or how questions and what, when, or where questions came up, how many different words per minute, and the activity recorded most. Rooms are not ranked.",
});

/** Look up help copy for a key; returns null for unknown keys. */
export function helpFor(key) {
    return HELP_TEXT[key] ?? null;
}
