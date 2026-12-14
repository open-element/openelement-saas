const find = (selector) => document.querySelector(selector);
const list = find("nav");
const title = find("#title");
const body = find("#body");
const search = find("#search");
const statusLine = find("[role=status]");
const empty = find("#empty");
const remove = find("#remove");
const key = "openElement.workspace.local-notes.v1";
let notes = [
  {
    title: "Launch checklist",
    body: "Before sharing the first build\n\n□ Open the invite link in a private window.\n□ Try the editor with only the keyboard.\n□ Check the layout on a small screen.\n□ Ask a teammate to write and find a note.\n\nAfter launch\n\nCollect the first three questions people ask. Use their wording to improve the welcome page.",
  },
  {
    title: "Interview outline",
    body: "Start with a recent example.\n\nWhen did you last need to find an old note?\nWhere did you look first?\nWhat helped you recognize the right one?\n\nFollow up\n\nAsk to see the process, with permission.",
  },
  {
    title: "Weekly review",
    body: "What shipped this week?\n\n\nWhat is still unclear?\n\n\nWhat should we try next week?",
  },
];
let snapshot;
let current;
function feedback(message) {
  if (statusLine.textContent !== message) statusLine.textContent = message;
}
try {
  snapshot = localStorage.getItem(key);
  if (snapshot !== null) {
    const saved = JSON.parse(snapshot);
    if (
      !Array.isArray(saved) ||
      !saved.every((n) => typeof n?.title === "string" && typeof n.body === "string")
    )
      throw Error();
    notes = saved;
  }
  feedback(snapshot === null ? "Example · Autosaves locally" : "Saved in this browser");
} catch {
  snapshot = undefined;
  feedback("Storage unavailable. Copy your notes before leaving.");
}
function save() {
  try {
    if (snapshot === undefined) throw Error();
    if (localStorage.getItem(key) !== snapshot) {
      feedback("Notes changed in another tab. Copy your edits and reload.");
      return;
    }
    const next = JSON.stringify(notes);
    localStorage.setItem(key, next);
    snapshot = next;
    feedback("Saved in this browser");
  } catch {
    feedback("Not saved. Copy your notes before leaving.");
  }
}
function draw() {
  const query = search.value.trim().toLowerCase();
  list.replaceChildren();
  for (const note of notes) {
    if (!(note.title + "\n" + note.body).toLowerCase().includes(query)) continue;
    const button = document.createElement("button");
    const name = document.createElement("span");
    const excerpt = document.createElement("span");
    name.textContent = note.title.trim() || "Untitled";
    excerpt.textContent = note.body.trim().slice(0, 120) || "Empty note";
    button.append(name, excerpt);
    if (current === note) button.setAttribute("aria-current", "true");
    button.addEventListener("click", () => openNote(note));
    list.append(button);
  }
  empty.hidden = !!list.childElementCount;
  empty.textContent = notes.length
    ? "No matches. Try another search."
    : "No notes yet. Choose New note to start.";
  find("#count").textContent = current ? Array.from(body.value).length + " characters" : "";
}
function openNote(note, focus = true) {
  current = note;
  title.value = note?.title ?? "";
  body.value = note?.body ?? "";
  find(".page").hidden = remove.hidden = !note;
  draw();
  if (focus) (note ? title : find("#add")).focus();
}
function edit() {
  current.title = title.value;
  current.body = body.value;
  save();
  draw();
}
title.addEventListener("input", edit);
body.addEventListener("input", edit);
title.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    body.focus();
  }
});
search.addEventListener("input", draw);
find("#add").addEventListener("click", () => {
  search.value = "";
  notes.unshift({ title: "", body: "" });
  save();
  openNote(notes[0]);
});
remove.addEventListener("click", () => {
  if (!confirm("Delete this note? This cannot be undone.")) return;
  const index = notes.indexOf(current);
  notes.splice(index, 1);
  search.value = "";
  save();
  openNote(notes[index] ?? notes[index - 1]);
});
find("main").hidden = false;
openNote(notes[0], false);
