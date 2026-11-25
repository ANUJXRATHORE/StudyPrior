# StudyPrior — Master Backlog

**Document version:** 2.4  
**Last updated:** 21 November 2026  
**Purpose:** Central reference for agreed product requirements, design decisions, implementation status, and items still requiring the owner's review.  
**Change-control rule:** Do not implement or redesign an item until Anuj has reviewed the current behaviour, considered the proposed options, and explicitly approved the change.

---

## 1. Product principles and working rules

1. StudyPrior should feel like a deliberately designed academic product, not an AI-generated template or an app crowded with features.
2. Prefer clear hierarchy, purposeful navigation, restrained decoration, consistent spacing, and straightforward wording.
3. Avoid duplicate destinations and controls. Every option should have a clear, distinct purpose.
4. Preserve functionality that is already working unless a change is explicitly approved.
5. Do not invent a new visual design and present it as the user's selected design.
6. Implement changes the user has already explicitly approved without repeatedly re-asking. Ask only when a material design or product decision is still genuinely unresolved.
7. Distinguish source-code presence, automated-test coverage, and actual visual/functional verification. A successful build alone does not prove a feature is complete.

## 2. Confirmed design decisions — latest user decisions

These decisions were explicitly supplied by the user on 20 November 2026.

| Area | Confirmed decision | Implementation status |
|---|---|---|
| My Subjects and Saved Topics | Keep them as separate destinations. | My Subjects moved into primary navigation; Saved Topics remains a separate primary destination in this batch. |
| More → Subjects | Remove the duplicate entry from More. Keep the actual My Subjects destination. | Removed from More; My Subjects is now in primary navigation. |
| Profile | Keep Profile as a separate account destination. Do not duplicate it inside Settings. | Kept in Shell account area; Profile row removed from Settings. |
| Decorative emojis | Remove decorative emojis from the Dashboard only. | Welcome wave and Top Priority fire emojis removed. |
| Functional icons | Keep useful functional/navigation icons; the request is about decorative emoji, not removing all icons. | Preserve. |

### Dashboard-specific emoji examples

- Remove the wave emoji after the welcome message.
- Remove the fire emoji beside “Top Priority Topics”.
- Remove other decorative emojis used on the Dashboard.
- Do not automatically replace each emoji with another decorative icon. Use typography, spacing, subtle colour, and hierarchy to create the minimalist look.
- Scope is the Dashboard only unless the user later approves a wider change.

## 3. Navigation and information architecture

### 3.1 My Subjects

- Keep as its own navigation destination.
- Represents the user's personal subject collection/list.
- Removing a subject from this list must not delete the shared catalog subject.

### 3.2 Saved Topics

- Keep as its own navigation destination, separate from My Subjects.
- Represents individual saved/bookmarked topics for quick access.
- Do not merge it into My Subjects without a new explicit decision.

### 3.3 Explore Topics and duplicate Subjects option

- Explore Topics is the destination for discovering subjects/topics.
- Remove the “Subjects” entry from More, as approved. Keep My Subjects as its own primary navigation destination and Explore Topics as the discovery destination.

### 3.4 Profile and Settings

- Profile belongs as one separate destination in the account/avatar menu.
- Do not duplicate Profile inside Settings.
- Settings should contain preferences, privacy/social controls, account/security controls, and app information rather than acting as another Profile link.

## 4. Settings and account management

The Settings page and route were added through the Settings/Logout repair patch. Compilation and automated tests passed after that patch, but each section still needs visual and functional verification in the browser.

| Requirement | Current status |
|---|---|
| Dedicated Settings page and route | Integrated; browser verification pending |
| Settings navigation link | User confirmed it is visible |
| Privacy section | Inspect content and behaviour |
| Social & Connections section | Inspect content and behaviour |
| Blocked Users list | Inspect actual list and actions |
| Unblock action | Present in current Settings experience; user identified missing confirmation |
| Unblock confirmation | Require confirmation before an unblock request is sent. | Added in this batch; browser verification pending. |
| App Info section | Verify content and layout |
| Logout at the bottom of Settings | Implemented in this patch; browser verification pending |
| Logout confirmation | Existing confirmation flow moved into Settings and retained; browser verification pending |
| Profile duplicated inside Settings | Must not be duplicated; Profile stays in account/avatar menu |

### 4.1 Logout confirmation — existing design retained; visual review pending

Previously discussed copy:

- Heading: **Confirm Logout**
- Message: **Do you really want to end your current session?**
- Confirm action: **Yes, Log Out**
- Cancel action: **No, Stay Logged In**

Previously discussed styling details included a compact white confirmation popup, soft red treatment (`#FFF1F2`), a red confirm action, and a light-grey cancel action. The current patch moves the existing confirmation flow without redesigning it. The user should review the rendered popup in the browser; do not replace it with a new mockup without approval.

### 4.2 Unblock confirmation

- Unblocking must not happen immediately on the first tap/click.
- Show a confirmation first.
- Cancellation leaves the account blocked.
- Confirming performs the unblock action.
- If the request fails, show an honest error and do not falsely indicate success.
- Suggested copy previously discussed: “Confirm Unblock”; “Are you sure you want to unblock this user? This will restore messaging between you and this account.” Actions: “No, Keep Blocked” and “Yes, Unblock”.
- This is the current functional copy in Batch 03. Its final visual styling remains open for review; do not treat the dialog as a user-approved visual design.

## 5. Dashboard and welcome experience

### 5.1 Minimalist Dashboard

- Remove decorative emojis from Dashboard only (see Section 2).
- Preserve functional icons and meaningful data visualisations.
- Avoid adding replacement decoration merely to fill the space.
- Review visual hierarchy, spacing, typography, and restrained colour use.

### 5.2 Welcome messages

The two previously discussed punchlines are:

1. “Know what actually matters, skip the guesswork”
2. “Here’s what matters today”

The earlier idea was to alternate these on opening. This item is in the user's active review queue; confirm desired rotation behaviour before implementing or changing it.

## 6. Completion audit — previously active review queue

The user asked to finish these older items quickly and defer optional refinements. The assembled source was inspected after applying the Settings repair, Implementation Batch 03, Dashboard Minimalist, and Dashboard/Settings patches. Items below distinguish code-level completion from the final browser acceptance check.

### 6.1 Subject Profile details

**Code status: Implemented.**
- Subject profile includes subject description, units/topics, topic relationship graph, community highlights, recurring advice themes, notes, and an “At a glance” summary.
- Topic profile includes written student feedback, contributor visibility rules, total rating counts, written-feedback/description/mistake counts, contributor counts, category summaries, and star distributions with percentages.
- The optional “Why is this topic important?” field is included in rating submission and shown alongside the relevant topic feedback. It does not affect priority score or confidence.
- Back navigation and links between subject/topic profiles are present.

**Browser check:** Submit an importance reason, reload the topic profile, and confirm the saved reason is visible. Confirm subject profiles open from Explore, Overview and My Subjects.

### 6.2 Notifications — read/unread

**Code status: Implemented.** Single-notification and mark-all-read actions exist; unread counts appear in navigation. Selecting a notification awaits the mark-read request and then navigates to its destination. Backend tests cover ownership and read-state behaviour.

**Browser check:** Open one unread notification and confirm its badge/count updates and the correct destination opens; also test Mark all as read.

### 6.3 My Subjects — removal and Undo

**Code status: Implemented.** Removal has a confirmation; it removes only the user's personal-list membership, not the shared catalogue record. Undo is surfaced through the toast for seven seconds. Backend tests cover user scoping and reversibility.

**Browser check:** Remove a subject, use Undo within seven seconds, then verify the subject remains in Explore and survives refresh.

### 6.4 Theme and hover effects

**Code status: Implemented.** The selector offers only Light and Dark. The Store applies a circular reveal when View Transitions are available, with a reduced-motion fallback. Hover, focus-visible and active states are present for navigation, cards, buttons, chips and controls.

**Browser check:** Toggle both themes; inspect selected state, transition, focus outline and reduced-motion fallback if available. Keep the current visual language; no restyling is required for completion.

### 6.5 Add New Subject workflow

**Code status: Implemented.** “Add a new subject” is linked from the Share Experience form and routes to a multi-step subject submission flow. It supports adding topics/units, saving drafts, duplicate detection and publishing/review status.

**Browser check:** Open Share Experience and verify the control is in that workflow, then exercise draft/save/cancel and a test submission without duplicating real catalogue records.

### 6.6 Welcome punchline rotation

**Code status: Completed in this batch.** Exactly the two user-approved lines are used, alternating on each Dashboard visit:
1. “Know what actually matters. Skip the guesswork.”
2. “Here's what matters today.”

The earlier third, legacy line “Study smarter. Prioritize what moves you forward.” has been removed from the rotation. No cycling occurs while the page remains open.

### 6.7 Message ordering and updates

**Code status: Implemented and regression assertion added in this batch.** Direct conversation messages are fetched oldest-to-newest; the API limits the response to the latest 100 and then returns them chronologically. Shared discussions are returned oldest-to-newest. The signed-in client polls messages and notifications every ten seconds while the page is visible; this is periodic refresh, not WebSocket/instant delivery. Existing drafts are preserved when fresh conversation data is merged.

**Browser check:** Send two messages from one account, reply from the other, refresh both sides, and verify chronological order, unread/read state and delivery receipts.

### 6.8 Senior profile improvements

**Code status: Implemented.** Senior profiles show bio, institution/department, member date, academic contribution links, contribution statistics/status, paginated public contribution feed, helpful voting, availability state and a private ask/conversation action. Pending-submission counts are only shown to the owner.

**Browser check:** Test one public opted-in profile, one unavailable/private profile, contribution pagination and helpful voting using test accounts.


## 7. Ask Everyone and shared discussions — preserve existing decisions

The user previously decided that Ask Everyone must offer two delivery modes, chosen by the asker:

1. **Private mode:** create separate private one-to-one conversations with each eligible helper.
2. **Shared mode:** create one common discussion visible to the asker and invited/participating helpers. Clearly disclose the visibility to the asker before sending.

Both modes must preserve:
- Helper opt-in eligibility.
- Privacy and participant access restrictions.
- Appropriate notifications.
- Correct membership and visibility.

**Status:** Core backend routes and automated tests for both modes passed in the current test run. Recheck UI clarity and end-to-end behaviour when doing manual QA.

## 8. Messaging and read receipts — preserve existing design decision

User-selected visual meanings:

| State | Intended treatment |
|---|---|
| Sent | Muted grey/blue send icon |
| Delivered | Teal/green double-check |
| Seen | Soft-blue eye icon |

Additional behaviour:
- Shared discussion receipts must track delivery and Seen status per helper.
- Support partial delivery/read state.
- Unread counts should be correct for direct messages and group discussions.

**Status:** Source code and backend tests for direct and shared receipts were present and passed in the reported test suite. Verify exact visual rendering and accessibility labels in browser.

## 9. Connect with Seniors — preserve existing decisions

- Senior profiles should show relevant profile details, role/department/branch/semester/year as applicable, expertise, and contributions.
- Senior controls whether they are available to receive questions/messages (opt-in).
- Students can ask questions and message eligible helpers.
- Senior profiles should include real contribution information/statistics.
- Private profiles must remain undiscoverable to others while accessible to their owner.
- Helpful contribution voting should be persistent and prevent self-voting.

**Status:** Backend behaviour has automated test coverage; visible UI and notification/update experience remain in the review queue.

## 10. Topic Relationship Graph — preserve implemented functionality

Previously implemented and tested features:
- Prerequisite relationships.
- Related-topic relationships.
- Directional prerequisite links.
- Relationships scoped to the same subject.
- Graph navigation and click-through.
- Persistence and relationship removal.
- Light/Dark theme support.

**Status:** Existing backend/frontend tests previously covered these behaviours. Do not regress them during other UI work.

## 11. Academic model and rating rules — preserve product requirements

- Academic priority must be computed from academic-relevance criteria.
- Difficulty remains a separate rating dimension and must not affect the priority score.
- Confidence is calculated independently and must not affect the priority score.
- Overall community rating and senior-only rating breakdown remain separate.
- Rating dimensions include exam relevance, difficulty, importance, interview relevance, student advice, and common mistakes.
- Juniors can add new subjects/topics for rating.
- Department/branch, account category (senior/junior), semester, and year information should be captured where relevant.

**Status:** Priority formula tests cover the requirement that difficulty and confidence do not change the score. Preserve this rule.

## 12. Personal lists, Saved Topics, and navigation safeguards

- My Subjects and Saved Topics remain separate (latest confirmed decision).
- My Subjects represents subjects personally added to the user's list.
- Saved Topics represents individually bookmarked topics.
- Removing a subject from My Subjects must not delete it from the shared catalog.
- Saved Topics must persist across refresh/restart as designed.
- Subject Profile navigation must work from relevant locations.

## 13. Existing visual/product details to preserve unless user approves changes

- Preserve the user's selected StudyPrior logo; do not replace it with a generated alternative.
- Keep the visual system clean and coherent.
- Dashboard decorative emoji removal is specifically approved; do not generalise that approval to every screen.
- Functional icons are not automatically decorative and should remain when they aid comprehension/navigation.

## 14. Technical state and verification snapshot

Reported after the Settings/Logout repair patch was applied locally:

| Check | Reported result |
|---|---:|
| `npm run build` | Passed |
| `npm test` | 29/29 passed |
| `npm run api:test` | 44/44 passed |
| `npm audit` | 0 vulnerabilities in the immediately preceding audit |
| React Router | Upgraded from v6 to v7 |
| Vite | 6.4.6 in reported build output |
| Backend | Express/Node API on port 4000 |
| Frontend | Vite dev server on port 5173 |

Important: These results are a historical verification snapshot from the conversation. Re-run checks after any further patch. Build/tests do not prove all visual requirements are complete.

## 15. Current implementation batch — 21 Nov 2026

The following approved changes are included in **StudyPrior Implementation Batch 03**. They are source-code changes; they still need to be applied to the user’s Mac project and then verified there.

| Change | Batch status |
|---|---|
| Remove decorative Dashboard emojis (welcome wave and Top Priority fire) | Implemented in source |
| Keep My Subjects and Saved Topics separate | Implemented as separate primary navigation entries |
| Remove duplicate More → Subjects entry | Implemented; My Subjects remains accessible in primary navigation |
| Keep Profile as a separate account destination and remove duplicate Profile row from Settings | Implemented in source |
| Add unblock confirmation before calling the API | Implemented in Settings source; browser verification pending |
| Add optional “Why is this topic important?” rating field | Implemented end-to-end with database migration v6 (500-character limit) |
| Show submitted importance reason in Topic Profile feedback | Implemented in source |
| Notification click marks read and navigates to its saved destination | Existing implementation verified in source; no duplicate rewrite needed |
| My Subjects removal confirmation and Undo | Existing implementation verified in source; Undo remains available for 7 seconds |

The importance reason is optional and independent of the numerical rating dimensions. It must not affect priority score or confidence. Migration v6 adds `ratings.importance_reason TEXT NOT NULL DEFAULT ''`, preserving existing rows.

### Batch 03 verification in the build environment

- Backend suite: **44/44 passed** after adding the migration and rating round-trip checks.
- TypeScript: `tsc --noEmit` passed.
- Frontend test runner and Vite production bundler could not complete in this Linux container because the provided `node_modules` archive contains macOS optional Rollup binaries, and dependency installation timed out. The user’s Mac should run the full build and frontend test suite after applying the patch.
- The user’s current installed dependency versions (React Router DOM 7.18.6, Vite 6.4.6, Vitest 4.1.12) are retained; this patch does not replace package files or the lockfile.

## 16. Remaining work — release acceptance, not feature development

The source audit found the eight previously active review items implemented. The remaining work is a concise browser smoke test on the user's Mac and a small alpha test; no new feature work is required before those checks.

### Browser smoke test

- [ ] Settings: privacy/security, blocked-user count, unblock confirmation Cancel/Confirm, Appearance, Social & Connections, App Info.
- [ ] Settings: Logout is at the bottom; cancel leaves the session active; confirm logs out and returns to sign-in using the previously selected confirmation design.
- [ ] Dashboard: welcome wave, two-line punchline rotation, four metric cards, real seven-day completed-plan activity, zero-activity empty bars, priority list.
- [ ] Navigation: More contains no duplicate Subjects item; Profile has one account destination; My Subjects and Saved Topics remain separate.
- [ ] Rating flow: optional importance reason saves and remains visible on Topic Profile; numeric priority remains unchanged by difficulty/confidence/reason.
- [ ] Subject flow: Add a new subject from Share Experience, draft flow, duplicate handling and publish/review flow.
- [ ] My Subjects: removal confirmation, seven-second Undo, personal-list-only removal, catalogue remains intact.
- [ ] Notifications: individual click/read/navigation, unread badges, mark-all-read.
- [ ] Messaging: chronological order, drafts preserved, polling updates, direct and shared receipts, blocking and unblock behaviour.
- [ ] Senior Profile: public/private availability, contribution feed, pagination, helpful vote and ask action.
- [ ] Light/Dark theme: transitions, hover/focus states and responsive layout.

### Release/validation after the smoke test

- Run `npm run build`, `npm test`, `npm run api:test`, and `npm audit` on the Mac after this patch.
- Run a small alpha test with a few student testers and collect feedback before tuning the recommendation formula.
- Keep high-concurrency stress and endurance testing as a later validation task; M4's synthetic checks are not a substitute for those tests.


## 17. Change log

- **v2.4 — 21 Nov 2026:** Finished the source audit of all eight previously active review areas; limited welcome punchline rotation to the two user-approved phrases; added an explicit chronological-order regression assertion for direct messages; converted the remaining queue to a short browser acceptance and alpha-testing checklist.

- **v2.3 — 21 Nov 2026:** Added the restrained welcome wave, real-data seven-day completed-plan activity chart, and moved Logout from the sidebar to the bottom of Settings while preserving the existing confirmation flow.
- **v2.1 — 21 Nov 2026:** Recorded the approved navigation cleanup, Dashboard emoji removal, optional importance-reason field, notification-click behaviour, and unblock confirmation. Added implementation and verification status for Batch 03.
- **v2.0 — 20 Nov 2026:** Added the user's latest explicit decisions: keep My Subjects and Saved Topics separate; remove More → Subjects; keep Profile in account/avatar menu, not duplicated in Settings; remove decorative emojis from Dashboard only. Added eight items to the active review queue. Reiterated approval-before-implementation rule.
- **v1.0 — earlier project discussions:** Consolidated existing StudyPrior requirements for Settings, Ask Everyone, messaging receipts, Connect with Seniors, Subject Profiles, topic relationships, academic rating model, personal lists, theme, and dashboard.

---

**Current instruction:** Implement items the user has explicitly approved. Do not stall by repeatedly asking about already-decided items. Preserve unresolved design decisions for a focused review when they materially affect the UI.

## 12. Dashboard minimalist refinement — approved 21 November 2026

After reviewing the live Dashboard screenshot, the user agreed that the remaining streak/flame presentation could be simplified if it improved visual restraint. The chosen implementation is deliberately consistent across the metrics row:

- Remove the orange streak pill from the top bar because it repeats the Study Streak metric already shown in the Dashboard cards.
- Remove all four coloured icon tiles from the Dashboard metric cards (Subjects, Important Topics, Saved Topics, Study Streak), rather than removing only the two flame icons and leaving an inconsistent card row.
- Keep the metric labels, values, card surfaces, and the small arrow affordances that indicate navigation.
- Keep functional navigation icons elsewhere in the app. This change does not remove sidebar icons, search, notification, or other functional controls.
- Keep the Dashboard-only scope. Do not remove icons from other pages unless separately approved.

**Status:** Prepared as a focused source patch; user-side build, frontend tests, and browser review are pending.


## 18. Dashboard refinement and Settings logout placement — approved 21 November 2026

After seeing the first minimalist dashboard screenshot, the user agreed to try two restrained visual additions rather than leave the page feeling empty:

- Add a subtle, thin-line abstract wave near the welcome area. It is decorative SVG line art, not an emoji, photo, gradient panel, or large illustration. Keep it low-contrast and out of the way of the welcome text and View all topics action.
- Add a compact “Your study activity” visual for the last seven days. It must use real per-user completion records from the existing `activity` table, grouped by date. The metric is completed study plans/sessions, not assumed time-on-task. Do not invent sample bars or simulated activity. When there is no activity, show zero values and a simple prompt to complete a study plan.
- The activity history is fetched as part of the authenticated `/me/state` response and is limited to the signed-in user's last seven days. It updates after planner changes that can affect completion history.
- Move the Logout action out of the sidebar and place it at the very bottom of the Settings page, after the About StudyPrior section. Reuse the existing confirmation flow and wording: “Confirm Logout”, “Do you really want to end your current session?”, “Yes, Log Out”, and “No, Stay Logged In”. Do not invent a new confirmation design; retain the previously selected styling already present in the app.

**Implementation status:** Source patch prepared. `tsc --noEmit` passed and backend suite passed **44/44**, including activity aggregation, deduplication and account-isolation assertions. The frontend Vitest runner and full Vite build could not run in this Linux workspace because the uploaded `node_modules` contains a macOS Rollup binary; re-run `npm run build` and `npm test` on the user's Mac after applying, then review both screens in Safari.

## 19. Public landing page and first-time visitor experience — approved 26 November 2026

**Goal:** Make a QR/link visit explain StudyPrior before asking a new visitor to create an account. The landing page is public; all existing student dashboard and account data remain behind authentication.

- [x] Signed-out visits to `/` show a public StudyPrior introduction.
- [x] Signed-in visits to `/` continue to open the authenticated Overview dashboard.
- [x] Landing page reuses the existing `Logo` / `LogoMark` component from `src/components/ui.tsx`; do not redraw or replace the StudyPrior mark.
- [x] Add clear Sign in and Get started paths to the existing `/login` and `/register` flows.
- [x] Include a concise problem statement, core features, how-it-works flow and transparent explanation of priority, difficulty and confidence.
- [x] Make the page responsive and respect the existing Light/Dark theme.
- [x] Fix the persistent empty bottom-centre toast shell: render the toast container only when a message exists. Keep actual feedback and Undo behaviour unchanged.
- [ ] Verify the Dropbox screenshot's exact pointer/cursor artefact from the original image. Dropbox metadata identifies the image but the image pixels were not available through the connector's text extraction; do not guess its identity or remove unrelated controls.
- [ ] Verify public landing, signup, login, dashboard and responsive layouts in desktop Safari and mobile browsers after deployment.

**Implementation files:** `src/pages/Landing.tsx`, `src/pages/Landing.css`, `src/App.tsx`, `index.html`.

