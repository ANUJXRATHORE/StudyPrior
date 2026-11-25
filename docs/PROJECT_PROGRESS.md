# StudyPrior — Project Progress

**Last updated:** 25 November 2026  
**Repository:** [ANUJXRATHORE/StudyPrior](https://github.com/ANUJXRATHORE/StudyPrior)  
**Live site:** https://studyprior.vercel.app

## Executive status

StudyPrior has completed its recorded M1–M4 development milestones and now has a hosted website. The current phase is deployment hardening, source/repository synchronization, and validating that the Supabase-backed hosted application preserves the existing workflows and data.

Source snapshot imported on 25 November 2026: the common React/Vite frontend, original Node.js/SQLite backend, tests, and project documents were restored from the latest Dropbox source archive. The deployment-specific files `index.html`, `vercel.json`, the hosted service selector, and the 586-line Supabase REST adapter were taken directly from the current Vercel deployment. The GitHub main branch now contains the combined hosted frontend implementation and the earlier local backend source.

## Milestone history

### M1 — Requirements and foundation
- Requirements/interviews and project scope established.
- Architecture, ERD, API design, and technology stack planned.
- Initial development environment and project setup established.

### M2 — Core application
- Authentication and academic catalog foundation.
- Subject/unit/topic data model and rating workflows.
- Weighted topic summary logic introduced.
- Product rule retained: academic relevance determines priority; difficulty is a separate dimension; confidence is independent.

### M3 — Product workflows and relationship graph
- Subject/topic publishing and rating workflows integrated with the API.
- Subject profile, contribution/rating summaries, saved topics, and senior-connection workflows developed.
- Topic relationship graph implemented with navigation and persistence checks.
- M3 project submission completed.
- Earlier recorded backend test suite: 36 passed, 0 failed.

### M4 — Comprehensive testing and optimization
The latest recorded M4 evidence (17 November 2026) reports:
- 44/44 backend tests passed; 0 failed, cancelled, or skipped.
- Frontend production build completed with TypeScript checks passing and Vite transforming 1,622 modules.
- An isolated synthetic dataset of 1,001 users, 40 subjects, 160 units, 1,600 topics, and 16,000 ratings was used for performance work.
- A repeatable catalog load suite completed 240/240 requests successfully across the reported runs.
- SQLite integrity and foreign-key checks passed on the test dataset.
- Selected repeated database reads/N+1 patterns were reduced in catalog, ratings, admin metrics, and pending-subject counts.
- Security and data-integrity paths were regression-tested.

M4 limitations explicitly recorded:
- The benchmark comparison was a limited run and should be repeated for stronger conclusions.
- Larger concurrency/endurance and CPU/memory/database-growth measurements remain follow-up work.
- No genuine quantified alpha-user feedback dataset was supplied; no empirical priority-weight tuning or measured alpha improvement is claimed.
- Conversation-list query-plan behavior should be rechecked at realistic message volume.
- Broader browser-level regression and accessibility checks remain follow-up work.

## Deployment progress — 25 November 2026

### Confirmed
- Vercel project studyprior exists and its stable domain is https://studyprior.vercel.app.
- The hosted website opens successfully.
- Supabase project is active and configured with the application's hosted environment variables.
- The hosted login flow was tested by the user and reported as working.
- A legacy-login migration path was deployed to support existing profile credentials during transition.

### Still being validated
- Full feature parity between the previous Node.js/SQLite backend and the Supabase-backed hosted implementation.
- Existing account and historical data integrity across all workflows, not just successful login.
- End-to-end testing of publishing, ratings, saved topics, notes/planner, messaging, Ask Everyone, notifications/receipts, graph navigation, and admin/moderation flows.
- Supabase Auth redirect/site URL configuration should be checked for sign-up, recovery, and email-based flows.

### Important architecture and deployment caveats
- The original development baseline used React + TypeScript + Vite, a Node.js API, and SQLite.
- The hosted frontend is deployed on Vercel and uses Supabase services for the cloud backend.
- The current Supabase Edge Function named studyprior-api does not yet represent every route from the former Node API; its documented route coverage is partial. Other operations are implemented through the hosted Supabase REST/RPC adapter and need workflow-by-workflow validation.
- The legacy-login Edge Function is deployed separately.
- The Vercel project is **not yet linked to this GitHub repository**. Pushing commits here does not currently trigger a Vercel deployment.
- The shared React/Vite files were restored from the original archive that supplied the deployed app; the hosted entry point, SPA rewrite, service selector, and Supabase adapter were retrieved directly from the current Vercel deployment. The original Node.js/SQLite backend and documentation are retained alongside them. Future changes can diverge until the Vercel project is linked to this repository.

## Current next steps

### P0 — Establish a reliable source of truth
1. **Completed:** import the common React/Vite frontend, local Node.js/SQLite backend, tests, and docs from the archive, plus the deployment-specific frontend files directly from Vercel.
2. **Completed for the frontend snapshot:** source files were retrieved directly from the current deployment. The local backend remains a separate, non-deployed development implementation.
3. **Completed:** the existing Vercel project is linked to `ANUJXRATHORE/StudyPrior`. Automatic deployment from `main` is verified: Vercel cloned the repository, completed `npm ci`, passed `tsc --noEmit`, transformed 1,629 Vite modules, and marked the production deployment `READY`.
4. Keep secrets, service-role keys, passwords, tokens, and local database files out of Git.

### P1 — Hosted workflow regression
1. Verify existing account sign-in and profile linkage.
2. Verify subject/topic browsing, publishing, and moderation.
3. Verify ratings, overall/senior-only summaries, priority, difficulty, and confidence.
4. Verify saved topics, personal lists, notes, drafts, planner, and activity.
5. Verify senior directory, direct messages, Ask Everyone private/shared modes, notifications, receipts, blocking, and reporting.
6. Verify relationship graph navigation and persistence.
7. Verify admin workflows and access controls.

### P2 — Production hardening
- Review Supabase RLS policies and Edge Function authorization.
- Validate Auth redirect URLs, recovery, and registration flows.
- Re-run tests against the hosted architecture and document the exact coverage.
- Add browser-level accessibility and regression checks.
- Add repeatable production-like performance, concurrency, and endurance checks.
- Collect structured student alpha feedback before considering empirical priority-weight changes.

## Change-control principles
- Preserve the existing product and previously agreed requirements.
- Do not mix difficulty into academic priority.
- Keep confidence independently calculated.
- Keep community and senior-only rating views distinct.
- Preserve private messaging and clearly disclose shared discussion visibility.
- Confirm major architectural or destructive changes before applying them.


## Supabase hardening — 25 November 2026

- Audited the hosted Supabase project: 25 public tables, 54 public RLS policies, and the current migration/Edge Function inventory.
- Audited profile row policies and direct table privileges. Found that authenticated users had table-level UPDATE on `profiles`, which made protected identity and authorization fields directly mutable despite the row-ownership policy.
- **Fixed and verified:** revoked table-level UPDATE from `authenticated`; restored column-level UPDATE only for `name`, `department`, `branch`, `college`, `enrollment_year`, `graduation_year`, `bio`, `available`, `public_profile`, and `theme`.
- Verified via PostgreSQL privilege checks that `role`, `auth_user_id`, `account_type`, `account_type_selected`, `semester`, enrollment number, profile identifiers, and creation timestamp are no longer directly updateable by authenticated clients. The controlled account-type RPC remains the intended route for one-time account category selection.
- Added the corresponding SQL migration to `supabase/migrations/20261125182238_studyprior_restrict_profile_update_grants.sql`.
- Remaining security advisories: leaked-password protection is disabled (enable in Supabase Auth settings); the no-policy INFO finding on the service-only legacy password table is intentional because RLS is enabled and no client policy is granted.
- Legacy account migration is not fully complete: one senior profile remains unlinked to Auth and still has its legacy credential record. Do not delete or rewrite that record without a successful owner login or an explicit verified recovery process.
- The hosted `studyprior-api` Edge Function still exposes only health, auth/me, and catalog routes. The frontend's Supabase REST/RPC adapter implements additional operations, but workflow-by-workflow end-to-end parity remains to be validated.


## Mandatory Auth and profile verification — 25 November 2026

### Code fixes now in production source
- Supabase signup confirmation URLs now explicitly redirect to the current app origin (for production: `https://studyprior.vercel.app`). This destination must be present in Supabase Auth's Redirect URL allow-list.
- Forgot-password already requests a redirect to `/reset-password`; the reset page now recognizes Supabase's recovery session from URL hash tokens rather than incorrectly requiring a legacy `?token=` parameter.
- If Supabase email confirmation is enabled, the signup UI now presents the "check your email" response as an informational success state instead of showing it as a failure.
- Profile password-change confirmation no longer claims that other devices were signed out; it reports only that the password changed successfully.
- Account profile edits remain constrained to allowed fields. PostgreSQL verification confirms role, auth link, and account category cannot be changed through ordinary authenticated profile updates.

### Live checks completed
- Production Vercel build for the Auth UI fixes completed successfully: TypeScript passed, 1,629 modules transformed, and deployment state READY.
- Stable production routes `/register`, `/forgot`, `/reset-password`, and `/profile/edit` each returned HTTP 200.
- No production error/fatal runtime log entries were found in the inspected 30-minute window.
- These are route/build/database checks, not a full email inbox test. Actual confirmation and password-reset emails still need one controlled end-to-end check using a test address.

### Auth settings blockers / owner action
- The Supabase organization is currently on the Free plan. Supabase's current Password Security documentation states that leaked-password protection is available on Pro and above. It therefore cannot be enabled under the current plan; no paid upgrade was made.
- Supabase Auth Site URL and Redirect URL allow-list could not be read or changed using the connected project tools. In the Supabase Dashboard, verify Site URL is `https://studyprior.vercel.app` and allow-list includes `https://studyprior.vercel.app` and `https://studyprior.vercel.app/reset-password`.
- Direct dashboard page: `https://supabase.com/dashboard/project/mvechjiuxcqqluazmgum/auth/url-configuration`.
- Leaked-password protection setting: `https://supabase.com/dashboard/project/mvechjiuxcqqluazmgum/auth/providers?provider=Email` (requires Pro plan).
