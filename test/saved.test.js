import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSavedIds, saveSavedIds } from "../lib/saved.js";
import { createApp } from "../server.js";

async function withTempSavedPath(fn) {
  const dir = await mkdtemp(join(tmpdir(), "job-board-saved-"));
  const savedPath = join(dir, "saved.json");
  try {
    await fn(savedPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function withServer(savedPath, fn) {
  const server = createApp({ savedPath });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("missing saved file returns an empty array", async () => {
  await withTempSavedPath(async (savedPath) => {
    const ids = await loadSavedIds(savedPath);
    assert.deepEqual(ids, []);
  });
});

test("saved IDs can be written and read", async () => {
  await withTempSavedPath(async (savedPath) => {
    await saveSavedIds(["j1", "j4"], savedPath);
    const ids = await loadSavedIds(savedPath);
    assert.deepEqual(ids, ["j1", "j4"]);
  });
});

test("valid job can be saved and retrieved", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      const initialRes = await fetch(`${baseUrl}/api/saved`);
      assert.equal(initialRes.status, 200);
      assert.deepEqual(await initialRes.json(), []);

      const saveRes = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j2" }),
      });
      assert.equal(saveRes.status, 201);
      const savedJob = await saveRes.json();
      assert.equal(savedJob.id, "j2");
      assert.equal(savedJob.company, "Kite Learning");

      const listRes = await fetch(`${baseUrl}/api/saved`);
      assert.equal(listRes.status, 200);
      const saved = await listRes.json();
      assert.deepEqual(saved.map((j) => j.id), ["j2"]);
    });
  });
});

test("duplicate saving is prevented", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      const first = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j1" }),
      });
      assert.equal(first.status, 201);

      const second = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j1" }),
      });
      assert.equal(second.status, 409);
      const body = await second.json();
      assert.ok(body.error);

      const listRes = await fetch(`${baseUrl}/api/saved`);
      assert.deepEqual((await listRes.json()).map((j) => j.id), ["j1"]);
    });
  });
});

test("unknown job ID returns 404 with a clear error", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "does-not-exist" }),
      });
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.match(body.error, /not found/i);
    });
  });
});

test("invalid request bodies return 400", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      const malformed = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{bad json",
      });
      assert.equal(malformed.status, 400);

      const empty = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "",
      });
      assert.equal(empty.status, 400);

      const missingId = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      assert.equal(missingId.status, 400);

      const wrongType = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: 123 }),
      });
      assert.equal(wrongType.status, 400);
    });
  });
});

test("saved jobs can be removed and removing an unsaved job returns 404", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j3" }),
      });

      const deleteRes = await fetch(`${baseUrl}/api/saved/j3`, { method: "DELETE" });
      assert.equal(deleteRes.status, 200);
      assert.deepEqual(await deleteRes.json(), { removed: "j3" });

      const listRes = await fetch(`${baseUrl}/api/saved`);
      assert.deepEqual(await listRes.json(), []);

      const missingRes = await fetch(`${baseUrl}/api/saved/j3`, { method: "DELETE" });
      assert.equal(missingRes.status, 404);
      const body = await missingRes.json();
      assert.match(body.error, /not found/i);
    });
  });
});

test("saved jobs persist across new server instances", async () => {
  await withTempSavedPath(async (savedPath) => {
    await withServer(savedPath, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/saved`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: "j6" }),
      });
      assert.equal(res.status, 201);
    });

    await withServer(savedPath, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/saved`);
      assert.equal(res.status, 200);
      const saved = await res.json();
      assert.deepEqual(saved.map((j) => j.id), ["j6"]);
    });
  });
});
