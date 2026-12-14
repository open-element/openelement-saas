"use strict";
const $ = (id) => document.getElementById(id);
const main = $("studio");
const dialog = document.querySelector("dialog");
const sample = (name, status, text) => ({
  name,
  status,
  date: new Date().toISOString(),
  events: [{ author: "Sample client", text }],
});
let projects = [
  {
    name: "Field studies",
    client: "Sable Press",
    items: [
      {
        name: "Dunes cover",
        versions: [
          sample(
            "dunes.svg",
            "In review",
            "The warm palette works well in print. Can we keep the sky clear for the masthead?",
          ),
        ],
      },
      { name: "Inside spread", versions: [] },
      { name: "Launch poster", versions: [] },
    ],
  },
  {
    name: "Studio identity",
    client: "Forma",
    items: [
      {
        name: "Primary mark",
        versions: [sample("mark.svg", "Approved", "Approved for the website and stationery.")],
      },
      { name: "Brand guidelines", versions: [] },
    ],
  },
];
let project,
  item,
  version,
  db,
  revision = 0,
  url;
const drafts = new WeakMap();
const current = () => item?.versions[0];
const src = (v) =>
  v.file
    ? URL.createObjectURL(new Blob([v.file.data], { type: v.file.type }))
    : v.name === "mark.svg"
      ? "/mark.svg"
      : "/dunes.svg";
function save() {
  if (!db) return;
  $("saved").textContent = "Saving…";
  const expected = revision++;
  const tx = db.transaction("studio", "readwrite");
  const store = tx.objectStore("studio");
  const check = store.get("revision");
  let conflict = false;
  check.onsuccess = () => {
    if ((check.result ?? 0) !== expected) {
      conflict = true;
      tx.abort();
      return;
    }
    store.put(projects, "projects");
    store.put(members, "members");
    store.put(expected + 1, "revision");
  };
  tx.oncomplete = () => {
    if (revision === expected + 1) $("saved").textContent = "Saved in this browser.";
  };
  tx.onabort = () => {
    db = null;
    $("saved").textContent = conflict
      ? "Another tab changed this studio. Download your work before reloading."
      : "Storage full or unavailable. Download your work before leaving.";
  };
}
function select(control, values, index) {
  control.replaceChildren(...values.map((v, i) => new Option(v, String(i))));
  control.selectedIndex = index;
}
function choose(next) {
  item = next;
  version = current();
  visit(project, item);
}
function openProject(next) {
  project = next;
  choose(project.items[0]);
}
function render() {
  if (main.hidden) {
    dashboard();
    return;
  }
  $("assign").hidden = !item;
  select(
    $("owner"),
    ["Unassigned", ...members.map((m) => m.name)],
    members.findIndex((m) => m.name === item?.owner) + 1,
  );
  select(
    $("projects"),
    projects.map((p) => p.name),
    projects.indexOf(project),
  );
  $("client").textContent = project.client;
  $("items").replaceChildren(
    ...project.items.map((i) => {
      const button = document.createElement("button");
      button.textContent = i.name;
      const status = document.createElement("small");
      status.textContent = i.versions[0]?.status ?? "Awaiting file";
      button.append(status);
      button.setAttribute("aria-current", String(i === item));
      button.onclick = () => choose(i);
      return button;
    }),
  );
  $("title").textContent = item?.name ?? "Add a deliverable";
  $("status").textContent = version?.status ?? "";
  const versions = item?.versions ?? [];
  select(
    $("history"),
    versions.map(
      (v, i) =>
        "V" +
        (versions.length - i) +
        " · " +
        v.status +
        " · " +
        new Date(v.date).toLocaleDateString(),
    ),
    versions.indexOf(version),
  );
  $("history").disabled = !version;
  $("name").textContent = version?.name ?? "";
  $("download").hidden = !version;
  $("pick").textContent = item ? "Upload version ↑" : "Add deliverable";
  if (url) URL.revokeObjectURL(url);
  const pdf = version?.file?.type === "application/pdf";
  $("preview").hidden = !version || pdf;
  $("preview").removeAttribute("src");
  $("empty").hidden = !!version && !pdf;
  $("empty").textContent = pdf
    ? "PDF · Download to review"
    : item
      ? "Upload the first version to start a review."
      : "Create a deliverable to collect versions and feedback.";
  if (version) {
    url = src(version);
    $("download").href = url;
    $("download").download = version.name;
    if (!pdf) {
      $("preview").src = url;
      $("preview").alt = item.name;
    }
  }
  $("thread").replaceChildren(
    ...(version?.events ?? []).map((event) => {
      const row = document.createElement("article");
      const author = document.createElement("b");
      author.textContent = event.author;
      row.append(author, event.text);
      return row;
    }),
  );
  $("comment").hidden = !version;
  $("feedback").value = drafts.get(version) ?? "";
  const active = version && version === current();
  $("send").hidden = !active || version.status !== "Draft";
  $("approve").hidden = $("revise").hidden = !active || version.status !== "In review";
  $("hint").textContent = !version
    ? "Feedback will appear here."
    : !active
      ? "Past version. Decisions apply to the latest version only."
      : version.status === "Changes requested"
        ? "Upload a revised file to begin a new review."
        : version.status === "Approved"
          ? "Approved for delivery. Download the file and export the manifest."
          : "Review decisions are recorded locally.";
}
$("projects").onchange = (e) => openProject(projects[e.target.value]);
$("history").onchange = (e) => {
  version = item.versions[e.target.value];
  visit(project, item, version);
};
function create(isProject) {
  $("new").reset();
  $("heading").textContent = isProject ? "New project" : "New deliverable";
  $("customer").hidden = !isProject;
  $("company").required = isProject;
  dialog.showModal();
}
$("create").onclick = () => create(true);
$("add").onclick = () => create(false);
$("cancel").onclick = () => dialog.close();
$("new").onsubmit = (e) => {
  e.preventDefault();
  const name = $("label").value.trim();
  if ($("company").required) {
    projects.unshift({ name, client: $("company").value.trim(), items: [] });
    openProject(projects[0]);
  } else {
    project.items.unshift({ name, versions: [] });
    choose(project.items[0]);
  }
  dialog.close();
  save();
};
$("pick").onclick = () => (item ? $("upload").click() : create(false));
$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  if (
    !["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"].includes(
      file.type,
    ) ||
    !file.size ||
    file.size > 25000000
  ) {
    alert("Choose a nonempty PNG, JPG, GIF, WebP or PDF up to 25 MB.");
    return;
  }
  const target = item;
  let data;
  try {
    data = await file.arrayBuffer();
  } catch {
    alert("Could not read the file. Please select it again.");
    return;
  }
  target.versions.unshift({
    file: { data, type: file.type, size: file.size },
    name: file.name,
    date: new Date().toISOString(),
    status: "Draft",
    events: [],
  });
  if (item === target) choose(item);
  else render();
  save();
};
$("preview").onerror = () => {
  $("preview").hidden = true;
  $("empty").hidden = false;
  $("empty").textContent = "Preview unavailable. Download to inspect the file.";
};
function record(author, text) {
  version.events.push({ author, text, date: new Date().toISOString() });
  render();
  save();
}
$("feedback").oninput = (e) => drafts.set(version, e.target.value);
$("comment").onsubmit = (e) => {
  e.preventDefault();
  const text = $("feedback").value.trim();
  if (!text) return;
  drafts.delete(version);
  record("Feedback", text);
};
for (const [id, status] of [
  ["send", "In review"],
  ["revise", "Changes requested"],
  ["approve", "Approved"],
]) {
  $(id).onclick = () => {
    version.status = status;
    record("Local decision", status);
  };
}
$("export").onclick = () => {
  const json = JSON.stringify(
    project,
    (key, value) => (key === "file" ? { type: value.type, bytes: value.size } : value),
    2,
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.download = project.name + "-manifest.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
function start(data) {
  if (data) projects = data;
  if (!db) $("saved").textContent = "Storage unavailable. Download files before leaving.";
  window.addEventListener("hashchange", route);
  route();
}
try {
  const request = indexedDB.open("oe-delivery-studio", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("studio");
  request.onerror = () => start();
  request.onsuccess = () => {
    const tx = request.result.transaction("studio");
    const store = tx.objectStore("studio");
    const data = store.get("projects");
    const roster = store.get("members");
    const stamp = store.get("revision");
    tx.oncomplete = () => {
      members = roster.result ?? [];
      db = request.result;
      revision = stamp.result ?? 0;
      start(data.result);
    };
    tx.onabort = () => start();
  };
} catch {
  start();
}
