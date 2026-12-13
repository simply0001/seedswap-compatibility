"use strict";

const REPO = "simply0001/seedswap-compatibility";

const STATUS = {
  plays: { label: "Plays", color: "#3ddc97", about: "Plays fine, as far as people got." },
  issues: { label: "Issues", color: "#ffb84a", about: "Plays, but with problems: slowdowns, missing sound, a part that closes." },
  boots: { label: "Boots", color: "#9aa7ff", about: "Gets to the title screen or menus, not into the game." },
  closes: { label: "Closes", color: "#ff6b6b", about: "Closes at launch or soon after, usually with an error." },
  none: { label: "Not tried", color: "#76767a", about: "No reports yet." }
};

const ORDER = ["plays", "issues", "boots", "closes"];

const MODES = {
  host: { label: "In a host", short: "Host" },
  home: { label: "From HOME", short: "HOME" }
};

const TONES = ["#3f6b55", "#4d5b8a", "#7a4e6b", "#80643a", "#3d6f7a", "#6a4f8c"];

const state = {
  games: [],
  filter: "all",
  mode: "any",
  query: "",
  selected: null,
  page: "games",
  shown: []
};

const $ = (id) => document.getElementById(id);

function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
  }
  for (const kid of kids.flat()) {
    if (kid === undefined || kid === null || kid === false) continue;
    n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

function tint(hex, a) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

function hash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function initials(name) {
  const skip = new Set(["the", "of", "a", "and", "-", "–", ":"]);
  const words = name.replace(/[:™®]/g, " ").split(/\s+/).filter((w) => w && !skip.has(w.toLowerCase()));
  const letters = words.slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return letters || "?";
}

function tile(game, big) {
  const t = el("div", { class: big ? "tile big" : "tile", style: game.icon ? "" : `background:${TONES[hash(game.id) % TONES.length]}` });
  if (game.icon) t.append(el("img", { src: game.icon, alt: "", loading: "lazy" }));
  else t.append(initials(game.name));
  return t;
}

function pill(text, color, opts = {}) {
  const p = el("span", { class: opts.solid ? "pill solid" : "pill" });
  p.style.background = opts.solid ? color : tint(color, 0.18);
  if (!opts.solid) p.style.color = color;
  if (opts.key) p.append(el("span", { class: "k" }, opts.key));
  p.append(text);
  return p;
}

function cmpVersion(a, b) {
  const pa = String(a || "").split(/[.\-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b || "").split(/[.\-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

function newest(a, b) {
  return String(b.date || "").localeCompare(String(a.date || "")) || cmpVersion(b.seedswap, a.seedswap);
}

function prepare(game) {
  game.reports = (game.reports || []).slice().sort(newest);
  game.status = {};
  for (const m of Object.keys(MODES)) {
    const r = game.reports.find((x) => x.mode === m);
    game.status[m] = r ? r.status : "none";
  }
  const tried = Object.values(game.status).filter((s) => s !== "none");
  game.best = tried.length ? tried.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))[0] : "none";
  game.search = [game.name, game.developer, game.publisher, game.titleId, ...(game.aliases || [])].filter(Boolean).join(" ").toLowerCase();
  return game;
}

function statusFor(game) {
  return state.mode === "any" ? game.best : game.status[state.mode];
}

function visible() {
  const q = state.query.trim().toLowerCase();
  return state.games.filter((g) => {
    if (q && !q.split(/\s+/).every((w) => g.search.includes(w))) return false;
    if (state.filter === "all") return state.mode === "any" || g.status[state.mode] !== "none";
    if (state.mode === "any") return Object.values(g.status).includes(state.filter);
    return g.status[state.mode] === state.filter;
  });
}

function renderCounts() {
  const reports = state.games.reduce((n, g) => n + g.reports.length, 0);
  $("stat").textContent = `${state.games.length} ${state.games.length === 1 ? "game" : "games"} • ${reports} ${reports === 1 ? "report" : "reports"}`;
}

function renderFilters() {
  const make = (key, label, color) => {
    const b = el("button", { class: state.filter === key ? "chip on" : "chip", type: "button", onclick: () => { state.filter = key; renderFilters(); renderList(); } });
    if (color) b.append(el("span", { class: "dot", style: `background:${color}` }));
    b.append(label);
    return b;
  };
  $("filters").replaceChildren(make("all", "All"), ...ORDER.map((s) => make(s, STATUS[s].label, STATUS[s].color)));
  const mode = (key, label) => el("button", { class: state.mode === key ? "chip on" : "chip", type: "button", onclick: () => { state.mode = key; renderFilters(); renderList(); } }, label);
  $("modes").replaceChildren(mode("any", "Any way"), mode("host", MODES.host.label), mode("home", MODES.home.label));
}

function rowFor(game) {
  const st = STATUS[statusFor(game)];
  const meta = el("div", { class: "row-meta" },
    el("span", { class: "sd", style: `background:${st.color}` }),
    game.publisher || "Unknown",
    el("span", { class: "sep" }, "•"),
    game.platform || "Switch 1"
  );
  const pills = el("div", { class: "row-pills" });
  const modes = state.mode === "any" ? Object.keys(MODES) : [state.mode];
  for (const m of modes) {
    const s = game.status[m];
    if (s === "none" && state.mode === "any") continue;
    pills.append(pill(STATUS[s].label, STATUS[s].color, { key: MODES[m].short }));
  }
  const li = el("li", {
    class: game.id === state.selected ? "row sel" : "row",
    tabindex: "-1",
    "data-id": game.id,
    onclick: () => go(`#/game/${game.id}`)
  }, tile(game), el("div", { class: "row-main" }, el("div", { class: "row-name" }, game.name), meta), pills);
  return li;
}

function renderList() {
  state.shown = visible();
  $("list").replaceChildren(...state.shown.map(rowFor));
  $("empty").hidden = state.shown.length > 0;
}

function markSelected() {
  for (const li of $("list").children) li.classList.toggle("sel", li.dataset.id === state.selected);
  const cur = $("list").querySelector(".row.sel");
  if (cur) cur.scrollIntoView({ block: "nearest" });
}

function reportLink(game) {
  const u = new URL(`https://github.com/${REPO}/issues/new`);
  u.searchParams.set("template", "report.yml");
  if (game) {
    u.searchParams.set("title", `Report: ${game.name}`);
    u.searchParams.set("game", game.name + (game.titleId ? ` (${game.titleId})` : ""));
  }
  return u.toString();
}

function kv(k, v) {
  if (v === undefined || v === null || v === "") return null;
  return el("div", { class: "kv-row" }, el("span", { class: "k" }, k), el("span", { class: "v", title: String(v) }, v));
}

function fact(k, v, cls) {
  if (!v) return null;
  return el("span", { class: cls }, el("b", null, k), v);
}

function reportCard(r, game) {
  const st = STATUS[r.status] || STATUS.none;
  const card = el("div", { class: "report" },
    el("div", { class: "report-top" },
      pill(MODES[r.mode] ? MODES[r.mode].label : "Unknown", "#a4a4a6"),
      pill(st.label, st.color),
      el("span", { class: "when" }, r.date || "")
    )
  );
  if (r.notes) card.append(el("p", null, r.notes));
  card.append(el("div", { class: "facts" },
    fact("Game", r.gameVersion),
    fact("Host", r.mode === "host" ? r.host : null),
    fact("SeedSwap", r.seedswap),
    fact("kaiHEN", r.kaihen),
    fact("Firmware", r.firmware),
    fact("Error", r.error, "err")
  ));
  if (r.images && r.images.length) {
    const shots = el("div", { class: "shots" });
    for (const im of r.images) {
      const src = typeof im === "string" ? im : im.src;
      const cap = typeof im === "string" ? "" : im.caption || "";
      shots.append(el("button", { type: "button", title: cap || "Screenshot", onclick: () => openViewer(src, cap) }, el("img", { src, alt: cap, loading: "lazy" })));
    }
    card.append(shots);
  }
  if (r.issue) card.append(el("div", { class: "src" }, el("a", { href: `https://github.com/${REPO}/issues/${r.issue}`, target: "_blank", rel: "noopener" }, "Report on GitHub")));
  return card;
}

function renderDetail() {
  const box = $("detail");
  const game = state.games.find((g) => g.id === state.selected);
  $("page-games").classList.toggle("open", !!game);
  if (!game) {
    box.replaceChildren(el("div", { class: "d-empty" }, state.games.length ? "Pick a game to see its reports." : "No games yet."));
    return;
  }
  const pills = el("div", { class: "pills" });
  for (const m of Object.keys(MODES)) {
    const s = game.status[m];
    if (s === "none") continue;
    pills.append(pill(STATUS[s].label, STATUS[s].color, { key: MODES[m].short }));
  }
  if (!pills.children.length) pills.append(pill(STATUS.none.label, STATUS.none.color));
  const last = game.reports[0];
  const kids = [
    el("button", { class: "chip back", type: "button", onclick: () => go("#/") }, "Back"),
    el("div", { class: "d-head" }, tile(game, true), el("div", { class: "d-title" }, el("h2", null, game.name), el("div", { class: "pub" }, game.publisher || "Unknown"), pills)),
    el("div", { class: "kv" },
      kv("Developer", game.developer),
      kv("Publisher", game.publisher),
      kv("Title ID", game.titleId),
      kv("Made for", game.platform || "Switch 1"),
      kv(MODES.host.label, STATUS[game.status.host].label),
      kv(MODES.home.label, STATUS[game.status.home].label),
      kv("Last report", last ? `${last.date}${last.seedswap ? ` on SeedSwap ${last.seedswap}` : ""}` : null)
    )
  ];
  const problem = game.reports.find((r) => r.status !== "plays" && r === game.reports.find((x) => x.mode === r.mode));
  if (problem) {
    const c = STATUS[problem.status].color;
    const b = el("div", { class: "box", style: `--c:${c};background:${tint(c, 0.1)}` },
      el("b", null, `${MODES[problem.mode] ? MODES[problem.mode].label : ""}: ${STATUS[problem.status].label}${problem.error ? ` (${problem.error})` : ""}`),
      el("span", null, problem.notes || "")
    );
    kids.push(b);
  }
  kids.push(el("div", { class: "reports-h" }, el("span", null, `Reports (${game.reports.length})`), el("a", { href: reportLink(game), target: "_blank", rel: "noopener" }, "Add one")));
  for (const r of game.reports) kids.push(reportCard(r, game));
  box.replaceChildren(...kids);
  box.scrollTop = 0;
}

function renderLegend() {
  $("legend").replaceChildren(...[...ORDER, "none"].flatMap((s) => [
    el("dt", null, pill(STATUS[s].label, STATUS[s].color)),
    el("dd", null, STATUS[s].about)
  ]));
}

function openViewer(src, cap) {
  $("viewer-img").src = src;
  $("viewer-img").alt = cap;
  $("viewer-cap").textContent = cap;
  $("viewer").hidden = false;
}

function closeViewer() {
  $("viewer").hidden = true;
  $("viewer-img").removeAttribute("src");
}

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [page, arg] = h.split("/");
  state.page = page === "report" || page === "about" ? page : "games";
  const wide = window.innerWidth > 820;
  state.selected = page === "game" && arg ? decodeURIComponent(arg) : (state.page === "games" && wide ? state.selected : null);
  if (state.page === "games" && wide && !state.selected && state.shown.length) state.selected = state.shown[0].id;
  for (const p of ["games", "report", "about"]) $(`page-${p}`).hidden = p !== state.page;
  for (const a of document.querySelectorAll(".pill-link")) a.classList.toggle("on", a.dataset.page === state.page);
  if (state.page === "games") {
    markSelected();
    renderDetail();
  }
  const g = state.games.find((x) => x.id === state.selected);
  document.title = g && state.page === "games" ? `${g.name} – SeedSwap Compatibility` : "SeedSwap Compatibility";
}

function step(d) {
  if (!state.shown.length) return;
  let i = state.shown.findIndex((g) => g.id === state.selected);
  i = i < 0 ? (d > 0 ? 0 : state.shown.length - 1) : Math.max(0, Math.min(state.shown.length - 1, i + d));
  history.replaceState(null, "", `#/game/${state.shown[i].id}`);
  route();
}

function keys(e) {
  if (!$("viewer").hidden) {
    if (e.key === "Escape") closeViewer();
    return;
  }
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/" && !typing) {
    e.preventDefault();
    go("#/");
    $("search").focus();
    return;
  }
  if (e.key === "Escape" && typing) {
    e.target.blur();
    return;
  }
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && state.page === "games") {
    e.preventDefault();
    step(e.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (typing) return;
  const pages = ["#/", "#/report", "#/about"];
  const at = ["games", "report", "about"].indexOf(state.page);
  if (e.key === "l" || e.key === "L") go(pages[(at + pages.length - 1) % pages.length]);
  if (e.key === "r" || e.key === "R") go(pages[(at + 1) % pages.length]);
}

async function load() {
  try {
    const res = await fetch("data/games.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    state.games = (data.games || []).map(prepare).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    state.games = [];
    $("empty").textContent = "Couldn't load the list. Try again later.";
  }
}

async function start() {
  $("report-link").href = reportLink(null);
  $("repo-link").href = `https://github.com/${REPO}`;
  $("gh-link").href = `https://github.com/${REPO}`;
  $("search").addEventListener("input", (e) => { state.query = e.target.value; renderList(); markSelected(); });
  $("viewer").addEventListener("click", closeViewer);
  document.addEventListener("keydown", keys);
  window.addEventListener("hashchange", route);
  renderFilters();
  renderLegend();
  await load();
  renderCounts();
  renderList();
  route();
}

start();
