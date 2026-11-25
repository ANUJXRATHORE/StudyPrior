# StudyPrior

StudyPrior is an academic topic-prioritization platform for students. It organizes subjects, units, and topics, and helps students make more informed study decisions using academic-relevance signals and experience shared by other students.

**Live website:** https://studyprior.vercel.app

## Current deployment

As of 25 November 2026:

- The frontend is deployed on Vercel at the stable address above.
- Supabase is connected for the hosted application's backend services, authentication, and PostgreSQL data.
- The hosted website has been opened and the user has confirmed that the current sign-in flow is working.
- The local development workflow is no longer required for ordinary website use. The laptop, VS Code, and local terminal can be closed without stopping the hosted website.
- The Vercel project is not yet linked to this GitHub repository. A push to this repository therefore does **not** automatically deploy to the live site yet.

This is a live deployment and an ongoing backend transition, not a claim that every feature has completed production parity testing. See [Deployment status](docs/DEPLOYMENT_STATUS.md) and [Project progress](docs/PROJECT_PROGRESS.md).

## Product areas

- **Discover:** browse subjects, units, and topics; support student-submitted subjects/topics with moderation.
- **Prioritize:** calculate topic priority from academic-relevance criteria. Difficulty remains a separate rating dimension, and confidence is calculated independently.
- **Learn from peers:** show community and senior-only rating summaries, advice, common mistakes, and contribution context.
- **Plan:** saved topics, personal lists, notes, drafts, planner, and activity tracking.
- **Connect:** eligible senior helpers, direct messages, private and shared Ask Everyone modes, message receipts, blocking, and reporting.
- **Understand relationships:** prerequisite and related-topic relationships with graph navigation.

## Milestone record

| Milestone | Recorded outcome |
|---|---|
| M1 — Requirements and foundation | Interviews/requirements, architecture, ERD, API and stack planning, and initial project setup. |
| M2 — Core platform | Authentication, academic catalog, topic ratings, and weighted summary logic; priority, difficulty, and confidence kept distinct. |
| M3 — Product workflows | Subject/topic publishing and ratings, subject profiles, peer/senior connection workflows, and topic relationship graph work. M3 submission completed. |
| M4 — Testing and optimization | Latest recorded backend regression: 44/44 tests passed. Synthetic-data performance checks, selected query optimizations, security and data-integrity checks were documented. |

Detailed evidence and limitations are recorded in [Project progress](docs/PROJECT_PROGRESS.md).

## Current architecture

**Hosted path**
- Frontend hosting: Vercel
- Backend platform: Supabase (PostgreSQL, Auth, REST/RPC access, and Edge Functions)
- Stable production URL: https://studyprior.vercel.app

**Earlier local development baseline**
- Frontend: React, TypeScript, Vite
- Local API: Node.js
- Local database: SQLite
- Local frontend/API ports: 5173 / 4000

The hosted Supabase integration is being validated against the existing application workflows. Do not assume that every legacy Node/SQLite route has already been ported to a dedicated Edge Function.

## Local development

The original development workflow used the project root and local commands:

```bash
npm ci
npm run api
npm run dev
```

The local API used the development SQLite database. These commands are for development only; they are not needed to open the live hosted website. Confirm the current scripts and environment configuration in the source before running them in a new environment.

## Important project rules

- Preserve existing product behavior unless a change is explicitly agreed.
- Keep academic priority based on academic relevance; do not fold difficulty into priority.
- Calculate confidence independently from priority.
- Keep overall community and senior-only rating summaries distinct.
- Support student-submitted subjects/topics so newer content can still receive feedback.
- Protect private conversations and clearly disclose visibility when a user chooses a shared discussion.

## Repository note

A source snapshot was imported on 25 November 2026. The common React/Vite frontend source, the `server/` Node.js + SQLite implementation, tests, and project documents were restored from `/StudyPrior-Latest.zip`. The current deployment-specific files—`index.html`, `vercel.json`, the hosted service selector, and the 586-line Supabase REST adapter—were taken directly from the current Vercel deployment. Together they form a source snapshot aligned with the hosted frontend while preserving the earlier local backend. No `.env` files, secrets, tokens, or local database files were added. The existing Vercel project is now linked to this GitHub repository. A push to `main` has been verified end to end: Vercel cloned this repository and completed a production deployment successfully. New pushes to `main` now trigger deployments automatically.
