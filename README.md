# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Saved jobs

I added a Saved Jobs feature on top of the existing Node server and page without adding any dependencies.

- `GET /api/saved`: returns the full job objects for saved jobs.
- `POST /api/saved` with `{ "jobId": "j1" }`: saves a valid job (`201`), rejects invalid bodies (`400`), unknown IDs (`404`), and duplicates (`409`).
- `DELETE /api/saved/:jobId`: removes a saved job (`200`) or returns `404` if it is not saved.
- `lib/saved.js`: reads and writes saved job IDs to `saved.json` (returns `[]` if the file does not exist yet).
- The page shows a **Save** button on every job (disabled as **Saved** once saved) and a **Saved jobs** section with **Remove** buttons. Search continues to work as before.

### Implementation decision

Only job IDs are stored in `saved.json`, and `GET /api/saved` resolves them against `jobs.json`. This keeps `jobs.json` as the single source of truth so job details are never duplicated or stale. `createApp({ savedPath })` also accepts a custom file path so tests run against temporary files instead of modifying real data.

### What could be improved next

- Add per-user saved jobs (once authentication exists) instead of a single shared `saved.json`.
- Serialize concurrent writes (or move to a database) if multiple users write at the same time.
- Add an optional browser-level end-to-end test alongside the API and unit tests.

### AI assistance disclosure

Antigravity was used for codebase inspection, implementation assistance, and automated test development. The implementation followed the reviewed requirements and technical decisions, and the final changes and test results were reviewed and verified.
