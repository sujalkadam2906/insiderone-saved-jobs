// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { findJob, loadJobs, searchJobs } from "./lib/jobs.js";
import { DEFAULT_SAVED_PATH, loadSavedIds, saveSavedIds } from "./lib/saved.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) {
    throw new SyntaxError("Empty JSON body");
  }
  return JSON.parse(raw);
}

export function createApp({ savedPath = DEFAULT_SAVED_PATH } = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }
      if (req.method === "GET" && url.pathname === "/api/saved") {
        const [jobs, savedIds] = await Promise.all([loadJobs(), loadSavedIds(savedPath)]);
        const savedJobs = savedIds.map((id) => findJob(jobs, id)).filter(Boolean);
        return sendJson(res, 200, savedJobs);
      }
      if (req.method === "POST" && url.pathname === "/api/saved") {
        let body;
        try {
          body = await readJson(req);
        } catch {
          return sendJson(res, 400, { error: "Invalid JSON body" });
        }
        if (
          !body ||
          typeof body !== "object" ||
          Array.isArray(body) ||
          typeof body.jobId !== "string" ||
          !body.jobId.trim()
        ) {
          return sendJson(res, 400, { error: "jobId is required and must be a non-empty string" });
        }
        const jobId = body.jobId.trim();
        const [jobs, savedIds] = await Promise.all([loadJobs(), loadSavedIds(savedPath)]);
        const job = findJob(jobs, jobId);
        if (!job) {
          return sendJson(res, 404, { error: "Job not found" });
        }
        if (savedIds.includes(jobId)) {
          return sendJson(res, 409, { error: "Job is already saved" });
        }
        savedIds.push(jobId);
        await saveSavedIds(savedIds, savedPath);
        return sendJson(res, 201, job);
      }
      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        const rawId = url.pathname.slice("/api/saved/".length);
        if (!rawId) {
          return sendJson(res, 404, { error: "Not found" });
        }
        let jobId;
        try {
          jobId = decodeURIComponent(rawId);
        } catch {
          return sendJson(res, 400, { error: "Invalid job ID" });
        }
        const savedIds = await loadSavedIds(savedPath);
        if (!savedIds.includes(jobId)) {
          return sendJson(res, 404, { error: "Saved job not found" });
        }
        await saveSavedIds(savedIds.filter((id) => id !== jobId), savedPath);
        return sendJson(res, 200, { removed: jobId });
      }
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }
      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
