# StudyPrior — M4 quick runbook

This runbook applies to the current integrated project. The performance tools and alpha-feedback page are already present; no patch ZIP or file copying is required.

## Start the app

For a fresh extraction, install the frontend dependencies once from the project root:

```bash
npm ci
```

Then use two terminals:

```bash
npm run api
```

```bash
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). Keep performance testing on an isolated synthetic database and never run a load test against the normal student database.

## Regression checks

```bash
npm run api:test
npm test
npm run build
```

Run frontend tests and build on the target development Mac after `npm ci`; npm installs the platform-appropriate Rollup native dependency for that machine.

## API load suite

Keep an isolated performance API running on port 4001. Then run from the project root:

```bash
PERF_URL=http://localhost:4001/api/v1/catalog PERF_COOKIE_FILE="$PWD/server/data/performance/perf-cookies.txt" node server/scripts/perf-run-suite.mjs
```

The suite writes timestamped JSON and Markdown reports under `server/data/performance/reports/`. It exits non-zero if one or more rounds fail. Do not point it at port 4000 or the real local database.

## Read-only database audit

Use the isolated performance database:

```bash
DB_PATH="$PWD/server/data/performance/studyprior-perf.db" node server/scripts/db-query-audit.mjs
```

The audit checks SQLite integrity, foreign keys, indexes and query plans. It does not create indexes or modify database rows. Evaluate changes only on a disposable copy and implement any permanent schema change through a versioned migration.

## Collect alpha feedback

Open [`alpha-feedback-form.html`](alpha-feedback-form.html) in a browser. It works offline and downloads anonymous JSON submissions; it does not automatically transmit responses. Put reviewed response files in `docs/alpha-feedback-responses/` and run:

```bash
node server/scripts/analyze-alpha-feedback.mjs
```

Review comments for personal information before sharing them. Do not claim a feedback sample size or formula improvement unless actual responses and regression checks support it.