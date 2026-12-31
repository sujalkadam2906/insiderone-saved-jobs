const list = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");
const message = document.getElementById("message");

let savedJobs = [];
let savedIds = new Set();

function formatJob(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

function showMessage(text = "") {
  message.textContent = text;
  message.hidden = !text;
}

function renderSaved() {
  savedList.innerHTML = "";
  if (savedJobs.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No saved jobs yet.";
    savedList.append(li);
    return;
  }
  for (const job of savedJobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Remove";
    button.addEventListener("click", () => removeJob(job.id, button));

    li.append(text, button);
    savedList.append(li);
  }
}

async function fetchSaved() {
  const res = await fetch("/api/saved");
  if (!res.ok) {
    throw new Error("Could not load saved jobs.");
  }
  savedJobs = await res.json();
  savedIds = new Set(savedJobs.map((job) => job.id));
  renderSaved();
}

async function show(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error("Could not load jobs.");
  }
  const jobs = await res.json();
  list.innerHTML = "";
  for (const job of jobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const button = document.createElement("button");
    button.type = "button";
    if (savedIds.has(job.id)) {
      button.textContent = "Saved";
      button.disabled = true;
    } else {
      button.textContent = "Save";
      button.addEventListener("click", () => saveJob(job.id, button));
    }

    li.append(text, button);
    list.append(li);
  }
}

async function saveJob(jobId, button) {
  button.disabled = true;
  showMessage("");
  try {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showMessage(data.error || "Could not save job.");
      button.disabled = false;
      return;
    }
    await refresh();
  } catch {
    showMessage("Could not save job.");
    button.disabled = false;
  }
}

async function removeJob(jobId, button) {
  button.disabled = true;
  showMessage("");
  try {
    const res = await fetch(`/api/saved/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      if (res.status === 404) {
        await refresh();
        showMessage(data.error || "That job was already removed.");
        return;
      }
      showMessage(data.error || "Could not remove saved job.");
      button.disabled = false;
      return;
    }
    await refresh();
  } catch {
    showMessage("Could not remove saved job.");
    button.disabled = false;
  }
}

async function refresh() {
  try {
    await fetchSaved();
    await show(search.value);
  } catch (err) {
    showMessage(err.message);
  }
}

search.addEventListener("input", () => {
  show(search.value).catch((err) => showMessage(err.message));
});

refresh();
