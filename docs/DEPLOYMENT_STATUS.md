# Deployment Status

**Last checked:** 25 November 2026  
**Live website:** https://studyprior.vercel.app  
**Vercel project:** studyprior  
**Supabase region:** ap-south-1

## Confirmed

- The production website opens at the stable Vercel domain.
- The user confirmed that the hosted login flow is working.
- The common React/Vite source, local Node.js/SQLite backend, tests, and docs were restored from the original archive; deployment-specific entry/config/service files were retrieved from the current Vercel deployment and imported.
- The frontend uses the Supabase REST adapter and hosted Supabase configuration.
- The Supabase project is active and the Vercel project has its public frontend environment variables configured.
- The previous local Node.js/SQLite backend is retained under `server/` for reference and local development; it is not the hosted backend runtime.

## GitHub source synchronization

- Repository: [ANUJXRATHORE/StudyPrior](https://github.com/ANUJXRATHORE/StudyPrior)
- Branch: `main`
- Frontend files: sourced from the current Vercel deployment.
- Local backend and project documents: sourced from `/StudyPrior-Latest.zip`.
- The hosted Supabase adapter and current service selector are included.
- No local database, `.env`, credentials, tokens, or service-role keys were imported.
- The Vercel project's Root Directory is configured to the repository root to match this GitHub file layout. The existing live deployment was rechecked after that settings change and still returns HTTP 200.
- The existing Vercel project is linked to `ANUJXRATHORE/StudyPrior` on GitHub. Automatic production deployment from `main` is verified: the post-connection commit was cloned, dependencies installed successfully, TypeScript validation passed, Vite transformed 1,629 modules, and Vercel marked the resulting deployment `READY`. Future pushes to `main` trigger Vercel production deployments.

## Not yet claimed as complete

- Full end-to-end production parity for every legacy backend route.
- Exhaustive workflow regression for ratings, publishing, messaging, Ask Everyone, receipts, planner, moderation, and admin operations.
- Complete migration of all former Node/SQLite routes into dedicated Supabase Edge Functions. The current hosted frontend uses Supabase REST/RPC access for multiple operations, while the `studyprior-api` Edge Function route coverage remains partial.
- Sign-up, password recovery, and email redirect flows have not all been re-verified.
- Full end-to-end production parity for every workflow remains unverified.

## Operational note

The hosted website does not depend on the user's laptop or local development servers. Local commands are only for development and testing. A Vercel/Supabase outage or project configuration issue can still temporarily affect availability.

## Supabase security hardening — 25 November 2026

- Audited 25 public tables and 54 public RLS policies.
- Fixed an excessive profile UPDATE grant: authenticated users can now update only ordinary profile settings. Protected identity, role, account-type, semester, enrollment identifier, and creation fields are not directly updateable.
- Verified PostgreSQL column privileges after the migration; controlled account-type selection remains via its dedicated RPC.
- SQL migration is versioned in GitHub at `supabase/migrations/20261125182238_studyprior_restrict_profile_update_grants.sql`.
- Open security follow-up: enable Supabase Auth leaked-password protection in project Auth settings.
- One legacy senior profile remains unlinked and has one legacy credential record; its owner must complete a successful login or verified recovery before the record is retired.
- One informational advisor finding for the service-only legacy credential table is expected: RLS is on and no client policy exists.
- The `studyprior-api` Edge Function currently has partial route coverage (health, auth/me, catalog); the frontend's direct Supabase adapter provides other calls. This is not yet a claim of full legacy API parity.


## Mandatory Auth/profile checks — 25 November 2026

- Supabase signup now explicitly uses the current app origin as the confirmation redirect destination.
- Password recovery already uses the `/reset-password` destination; the reset screen now accepts Supabase's hash-based recovery session.
- Signup handles the email-confirmation-required response as an informational success state.
- Profile password-change confirmation text was corrected so it does not claim other sessions were revoked.
- The Auth/profile code is in GitHub `main` and Vercel's Git integration deploys each change automatically.
- Stable production routes `/register`, `/forgot`, `/reset-password`, and `/profile/edit` were each checked and returned HTTP 200. A production build passed TypeScript and Vite checks. Actual confirmation/reset email delivery still needs a controlled test-inbox round trip.
- **Required Auth dashboard check:** Site URL should be `https://studyprior.vercel.app`; allowed Redirect URLs should include `https://studyprior.vercel.app` and `https://studyprior.vercel.app/reset-password`. Dashboard URL: https://supabase.com/dashboard/project/mvechjiuxcqqluazmgum/auth/url-configuration
- **Leaked-password protection is blocked by plan:** current organization plan is Free; Supabase documents this feature as Pro+ only. No subscription upgrade was performed. Auth provider settings: https://supabase.com/dashboard/project/mvechjiuxcqqluazmgum/auth/providers?provider=Email
