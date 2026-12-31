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

## Saved Jobs

### What I Built

I extended the existing job board with a Saved Jobs feature. Users can save jobs, view them in a separate section, and remove them whenever needed. Saved jobs persist across page reloads using a JSON file on the server.

Also implemented three REST API endpoints for saving, retrieving, and removing jobs, along with automated tests covering normal operations and edge cases.

### How to Run

Requires Node.js 20 or newer. No additional packages are required.

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Run the tests:

```bash
npm test
```

### One Technical Decision

I chose to store only job IDs in `saved.json` rather than duplicating complete job objects. This keeps `jobs.json` as the single source of truth, avoids redundant data, and ensures saved jobs use the latest available job information.

### What I Would Improve Next

I would add proper user-specific persistence and authentication, allowing each user to maintain their own saved jobs across devices. For the current single-user assignment, file-based JSON storage keeps the implementation lightweight and avoids introducing unnecessary infrastructure.
