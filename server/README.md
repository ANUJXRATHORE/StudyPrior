# StudyPrior API

The active backend is a dependency-free Node.js API using Node's built-in HTTP server and SQLite. It requires **Node.js 22.13+**. No separate `npm install` is needed inside `server/`.

## Start from the project root

```bash
npm run api
```

The API listens on `http://localhost:4000` by default. Health check: `http://localhost:4000/api/v1/health`. The database defaults to `server/data/studyprior.db` because the process runs from this directory.

## Run backend tests

From the project root:

```bash
npm run api:test
```

Or from this directory:

```bash
npm test
```

Optional end-to-end adapter check:

```bash
npm run e2e
```

This optional check uses `npx tsx`; npm may download that temporary runner the first time it is used. It starts an in-memory test database and does not touch the local student database.

## Available maintenance tools

- `scripts/db-query-audit.mjs` — read-only SQLite integrity/index/query-plan audit.
- `scripts/perf-seed.mjs`, `scripts/perf-benchmark-auth-v2.mjs` and `scripts/perf-run-suite.mjs` — synthetic-data performance testing. Use an isolated performance database and never point a load test at the live student database.
- `scripts/analyze-alpha-feedback.mjs` — aggregates anonymous alpha-feedback JSON files.

The local database, WAL/SHM files and `.dev-session-secret` are stored under `data/`. They are intentionally excluded from Git; preserve them in the local backup.