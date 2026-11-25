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
- Automatic GitHub-to-Vercel deployment is not enabled yet.

## Operational note

The hosted website does not depend on the user's laptop or local development servers. Local commands are only for development and testing. A Vercel/Supabase outage or project configuration issue can still temporarily affect availability.
