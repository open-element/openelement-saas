"use strict";
let members = [];
const thumbs = [];
const roles = ["Designer", "Reviewer", "Project lead", "Client"];
const statusOf = (i) => i.versions[0]?.status ?? "Awaiting file";
const keyOf = (list, obj) => list.length - list.indexOf(obj);
const reviewURL = (p, i, v) =>
  "#review/" +
  keyOf(projects, p) +
  (i ? "/" + keyOf(p.items, i) : "") +
  (v ? "/" + keyOf(i.versions, v) : "");
function visit(p, i, v) {
  const hash = reviewURL(p, i, v);
  if (location.hash === hash) route();
  else location.hash = hash;
}
function route() {
  const [, p, i, v] = location.hash.split("/");
  const page = location.hash.slice(1).split("/")[0];
  const section = ["review", "team", "files"].includes(page) ? page : "overview";
  for (const a of document.querySelectorAll("nav a")) {
    if (a.hash === "#" + section) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  document.title = section[0].toUpperCase() + section.slice(1) + " · openElement Workspace";
  main.hidden = section !== "review";
  $("dashboard").hidden = !main.hidden;
  if (main.hidden) {
    if (url) URL.revokeObjectURL(url);
    dashboard();
  } else {
    clearThumbs();
    project = projects[projects.length - Number(p)] ?? projects[0];
    item = project.items[project.items.length - Number(i)] ?? project.items[0];
    version = item?.versions[item.versions.length - Number(v)] ?? current();
    history.replaceState(null, "", reviewURL(project, item, v ? version : null));
    $("owner").onchange = () => {
      item.owner = members[$("owner").selectedIndex - 1]?.name;
      save();
    };
    render();
  }
  window.scrollTo(0, 0);
}
function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}
function link(href, cls, ...children) {
  const a = el("a", cls, ...children);
  a.href = href;
  return a;
}
function clearThumbs() {
  for (const u of thumbs.splice(0)) URL.revokeObjectURL(u);
}
function thumb(v) {
  if (!v || v.file?.type === "application/pdf") return el("span", "placeholder", v ? "PDF" : "—");
  const img = el("img", "art");
  img.alt = "";
  img.src = src(v);
  thumbs.push(img.src);
  img.onerror = () => img.replaceWith(el("span", "placeholder", "Image"));
  return img;
}
function dashboard() {
  clearThumbs();
  const root = $("dashboard");
  const rows = projects.flatMap((p) => p.items.map((i) => ({ p, i, v: i.versions[0] })));
  const files = rows.filter((r) => r.v);
  const page = location.hash.split("/")[0];
  root.replaceChildren();
  const title = el("h1", "", page === "#files" ? "Files" : page === "#team" ? "Team" : "Overview");
  const head = el("div", "row heading", title);
  root.append(head);
  if (page === "#team") {
    team(root, rows);
    return;
  }
  if (page === "#files") {
    head.append(el("span", "meta", files.length + " latest files"));
    root.append(el("p", "", "Open a file to see earlier versions, feedback and downloads."));
    for (const { p, i, v } of files) {
      root.append(
        link(
          reviewURL(p, i),
          "fileRow",
          thumb(v),
          el("div", "", el("b", "", v.name), el("small", "", p.name + " / " + i.name)),
          el("span", "meta", "V" + i.versions.length + " · " + v.status),
          el("span", "meta", i.owner || "Unassigned"),
        ),
      );
    }
    return;
  }
  const createButton = el("button", "primary", "＋ New project");
  createButton.onclick = () => create(true);
  head.append(createButton);
  const counts = new Map();
  for (const { i } of rows) counts.set(statusOf(i), (counts.get(statusOf(i)) || 0) + 1);
  const metrics = el("div", "metrics", el("b", "", rows.length + " deliverables"));
  for (const [status, n] of counts) metrics.append(el("span", "", n + " " + status.toLowerCase()));
  const cards = el("div", "cards");
  const activity = [];
  for (const p of projects) {
    const done = p.items.filter((i) => statusOf(i) === "Approved").length;
    const cover =
      p.items.find((i) => i.versions[0] && i.versions[0].file?.type !== "application/pdf") ??
      p.items.find((i) => i.versions.length);
    const progress = el("progress", "");
    progress.max = p.items.length || 1;
    progress.value = done;
    progress.setAttribute("aria-label", p.name + " approved");
    cards.append(
      link(
        reviewURL(p, cover),
        "card",
        thumb(cover?.versions[0]),
        el("small", "", p.client),
        el("h3", "", p.name + " ↗"),
        progress,
        el(
          "small",
          "",
          p.items.length
            ? done + " of " + p.items.length + " approved"
            : "Add your first deliverable",
        ),
      ),
    );
    for (const i of p.items) {
      for (const v of i.versions) {
        const entries = [
          { date: v.date, text: v.file ? "Uploaded " + v.name : "Sample · " + v.status },
          ...v.events.filter((e) => e.date),
        ];
        for (const e of entries) activity.push({ p, i, v, ...e });
      }
    }
  }
  const feed = el("div", "feed", el("h2", "", "Recent activity"));
  activity.sort((a, b) => b.date.localeCompare(a.date));
  for (const { p, i, v, date, text, author } of activity.slice(0, 6)) {
    const message = author === "Feedback" ? "Feedback · " + text : text;
    feed.append(
      link(
        reviewURL(p, i, v),
        "entry",
        el("small", "", p.name + " / " + i.name + " · V" + keyOf(i.versions, v)),
        el("b", "", message),
        el(
          "small",
          "",
          new Date(date).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
        ),
      ),
    );
  }
  const list = el("div", "work", el("h2", "", "Projects"), cards, el("h2", "", "Deliverables"));
  for (const { p, i } of rows)
    list.append(
      link(
        reviewURL(p, i),
        "task",
        el(
          "div",
          "",
          el("b", "", i.name),
          el("small", "", p.name + (i.owner ? " · " + i.owner : "")),
        ),
        el("span", "meta", statusOf(i) + " →"),
      ),
    );
  root.append(metrics, el("div", "columns", list, feed));
}
function team(root, rows) {
  root.append(
    el(
      "p",
      "",
      "Local roster only. Roles describe responsibilities. No invitations, emails or account access.",
    ),
  );
  const name = el("input", "");
  name.placeholder = "Member name";
  name.setAttribute("aria-label", "Member name");
  name.required = true;
  name.maxLength = 70;
  name.pattern = ".*\\S.*";
  const role = el("select", "");
  role.setAttribute("aria-label", "New member role");
  select(role, roles, 0);
  const form = el("form", "person", name, role, el("button", "primary", "Add member"));
  name.oninput = () => name.setCustomValidity("");
  form.onsubmit = (e) => {
    e.preventDefault();
    const value = name.value.trim();
    if (members.some((m) => m.name.toLowerCase() === value.toLowerCase())) {
      name.setCustomValidity("Choose a unique name.");
      name.reportValidity();
      return;
    }
    members.push({ name: value, role: roles[role.selectedIndex] });
    save();
    dashboard();
  };
  root.append(form);
  for (const m of members) {
    const picker = el("select", "");
    picker.setAttribute("aria-label", "Role for " + m.name);
    select(picker, roles, roles.indexOf(m.role));
    picker.onchange = () => {
      m.role = roles[picker.selectedIndex];
      save();
    };
    const remove = el("button", "", "Remove");
    remove.onclick = () => {
      if (!confirm("Remove " + m.name + " and clear their assignments?")) return;
      for (const { i } of rows) if (i.owner === m.name) delete i.owner;
      members = members.filter((other) => other !== m);
      save();
      dashboard();
    };
    root.append(el("div", "person", el("b", "", m.name), picker, remove));
  }
  root.append(el("h2", "", "Assignments"));
  if (!members.length) root.append(el("p", "", "Add a member to assign deliverables."));
  for (const { p, i } of rows) {
    const picker = el("select", "");
    select(
      picker,
      ["Unassigned", ...members.map((m) => m.name)],
      members.findIndex((m) => m.name === i.owner) + 1,
    );
    picker.disabled = !members.length;
    picker.setAttribute("aria-label", "Owner of " + p.name + " / " + i.name);
    picker.onchange = () => {
      i.owner = members[picker.selectedIndex - 1]?.name;
      save();
    };
    root.append(
      el("div", "person", link(reviewURL(p, i), "", i.name, el("small", "", p.name)), picker),
    );
  }
}
