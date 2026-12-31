// Reading and writing saved job IDs as JSON.
import { readFile, writeFile } from "node:fs/promises";

export const DEFAULT_SAVED_PATH = new URL("../saved.json", import.meta.url);

export async function loadSavedIds(path = DEFAULT_SAVED_PATH) {
  try {
    const raw = await readFile(path, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

export async function saveSavedIds(ids, path = DEFAULT_SAVED_PATH) {
  await writeFile(path, JSON.stringify(ids, null, 2) + "\n", "utf8");
}
