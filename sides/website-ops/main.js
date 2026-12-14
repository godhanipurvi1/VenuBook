(function () {
  "use strict";
  if (window.OpsAdmin) return;

  const PAGE_DIR = "/sides/website-ops/pages/";
  const PAGE_FILES = ["dashboard", "organisers", "bookings", "events", "faqs", "activity", "profile"];

  // Every rule is scoped to #ops-admin, so the public site's styles are not affected.
  const CSS = `
#ops-admin{position:fixed;inset:0;display:flex;background:#f4f4f8;color:#1d1f3b;font:15px "Segoe UI",system-ui,Arial,sans-serif;z-index:9999;text-align:left}
#ops-admin *{box-sizing:border-box}
#ops-admin aside{width:290px;flex-shrink:0;background:#fff;border-right:1px solid #e3e3ec;display:flex;flex-direction:column;padding:28px 18px}
#ops-admin .brand{font-size:30px;font-weight:700;color:#5141c1;padding:0 8px;line-height:1}
#ops-admin .sub{font-size:12px;color:#6b6f85;letter-spacing:.06em;padding:8px 8px 28px}
#ops-admin nav a{display:block;padding:13px 15px;border-radius:8px;color:#1d1f3b;text-decoration:none;font-size:16px;margin-bottom:4px;cursor:pointer}
#ops-admin nav a:hover{background:#f6f6fb}
#ops-admin nav a.on{background:#ebe8fb;color:#5141c1;font-weight:600}
#ops-admin .out{margin-top:auto}
#ops-admin main{flex:1;overflow:auto;padding:26px 36px 40px;min-width:0}
#ops-admin .crumb{color:#6b6f85;font-size:14px}
#ops-admin h1{font-size:32px;margin:8px 0 22px;font-weight:700}
#ops-admin h3{margin:0 0 14px;font-size:18px}
#ops-admin .card{background:#fff;border:1px solid #e3e3ec;border-radius:10px;padding:24px;margin-bottom:18px}
#ops-admin .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:18px;margin-bottom:18px}
#ops-admin .grid .card{margin:0;min-height:140px}
#ops-admin .n{font-size:34px;font-weight:700}
#ops-admin .l{font-size:15px;margin-top:20px;color:#2a2d48}
#ops-admin .two{display:grid;grid-template-columns:1fr 1fr;gap:18px}
#ops-admin .two .card{margin:0}
#ops-admin .btn{padding:10px 16px;border:1px solid #e3e3ec;border-radius:8px;background:#fff;color:#1d1f3b;font:inherit;font-weight:600;cursor:pointer;margin-right:6px}
#ops-admin .btn.pri{background:#5141c1;border-color:#5141c1;color:#fff}
#ops-admin .btn:disabled{color:#a7abbd;background:#f2f2f6;border-color:#e6e6ee;cursor:not-allowed}
#ops-admin .badge{display:inline-block;padding:5px 12px;border-radius:999px;font-size:13px;font-weight:600}
#ops-admin .ok{background:#d5f5ee;color:#0c7a62}
#ops-admin .no{background:#fde3e3;color:#c0262c}
#ops-admin .note{color:#6b6f85;font-size:14px;margin:14px 0 0}
#ops-admin table{width:100%;border-collapse:collapse}
#ops-admin th{text-align:left;font-size:13px;color:#6b6f85;font-weight:600;text-transform:uppercase;padding:12px 10px;border-bottom:1px solid #e3e3ec}
#ops-admin td{padding:18px 10px;border-bottom:1px solid #e3e3ec;vertical-align:top}
#ops-admin td small{display:block;color:#6b6f85;margin-top:4px}
#ops-admin input,#ops-admin textarea{width:100%;font:inherit;padding:12px 14px;border:1px solid #d7d8e2;border-radius:8px;background:#fff;color:#1d1f3b}
#ops-admin textarea{min-height:64px;resize:vertical}
#ops-admin label{display:block;color:#6b6f85;font-size:14px;margin:0 0 6px}
#ops-admin .field{margin-bottom:16px}
#ops-admin .row{display:flex;gap:12px;align-items:center;margin:4px 0 10px}
#ops-admin .kv{display:grid;grid-template-columns:120px 1fr;gap:18px 20px;font-size:16px}
#ops-admin .kv div:nth-child(odd){color:#6b6f85}
#ops-admin .perm{display:flex;justify-content:space-between;align-items:center;padding:14px 10px;border-bottom:1px solid #e3e3ec;font-size:16px}
#ops-admin .toast{position:fixed;bottom:24px;right:24px;background:#1d1f3b;color:#fff;padding:12px 18px;border-radius:8px;display:none;max-width:420px}
@media (max-width:1100px){#ops-admin .grid{grid-template-columns:repeat(3,1fr)}#ops-admin .two{grid-template-columns:1fr}}
`;

  // Shared helpers that every page file uses through window.OpsAdmin.
  const OpsAdmin = {
    pages: [],
    actions: {},
    me: null,
    register(page) {
      OpsAdmin.pages.push(page);
      Object.assign(OpsAdmin.actions, page.actions || {});
    },
    api, esc, fmtTime, fmtDate, money, can, toast, activityTable,
  };
  window.OpsAdmin = OpsAdmin;

  function esc(s) {
    return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }
  function fmtTime(ms) {
    return new Date(ms).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  }
  function fmtDate(s) {
    return new Date(s + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function money(n) {
    return "\u20B9" + Number(n).toLocaleString("en-IN");
  }
  function can(perm) {
    return !!OpsAdmin.me && OpsAdmin.me.permissions.some(p => p.name === perm && p.granted);
  }
  function activityTable(rows) {
    return rows.length
      ? `<table><tr><th>When</th><th>Action</th><th>Target</th></tr>${rows.map(r => `<tr><td>${fmtTime(r.at)}</td><td>${esc(r.action)}</td><td>${esc(r.target)}</td></tr>`).join("")}</table>`
      : `<p>No activity yet.</p>`;
  }

  async function api(path, body, method) {
    const res = await fetch("/api/ops" + path, {
      method: method || (body !== undefined ? "POST" : "GET"),
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  // Layout

  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "ops-admin";
  root.innerHTML = `
    <aside>
      <div class="brand">Foyer</div>
      <div class="sub">ADMIN \u00B7 OPERATIONS</div>
      <nav id="ops-nav"></nav>
      <div class="out"><button class="btn" id="ops-logout">Log out</button></div>
    </aside>
    <main id="ops-main"></main>
    <div class="toast" id="ops-toast"></div>`;
  document.body.appendChild(root);

  const main = root.querySelector("#ops-main");
  let active = null;

  function toast(msg) {
    const t = root.querySelector("#ops-toast");
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.style.display = "none"), 2600);
  }

  function renderNav() {
    root.querySelector("#ops-nav").innerHTML = OpsAdmin.pages.map(p =>
      `<a data-key="${p.key}" class="${p === active ? "on" : ""}">${p.label}</a>`).join("");
  }

  async function render() {
    renderNav();
    if (!active) return;
    try {
      if (!OpsAdmin.me) OpsAdmin.me = await api("/me");
      const html = await active.render();
      main.innerHTML = `<div class="crumb">Admin / ${active.title}</div><h1>${active.title}</h1>${html}`;
    } catch (err) {
      OpsAdmin.me = null;
      main.innerHTML = `<div class="card"><h3>The admin console is not available</h3><p>${esc(err.message)}</p>
        <p>Log in with an admin account at <a href="/">the Foyer site</a>, then reload this page.</p></div>`;
    }
  }

  // Loads each page file in order. Each file calls OpsAdmin.register() when it runs.
  function loadPage(name) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PAGE_DIR + name + ".js";
      s.onload = resolve;
      s.onerror = () => reject(new Error("Missing page file: " + name + ".js"));
      document.body.appendChild(s);
    });
  }

  (async function start() {
    try {
      for (const f of PAGE_FILES) await loadPage(f);
    } catch (err) {
      main.innerHTML = `<div class="card">${esc(err.message)}</div>`;
      return;
    }
    active = OpsAdmin.pages[0];
    render();
  })();

  root.querySelector("#ops-nav").addEventListener("click", e => {
    const a = e.target.closest("[data-key]");
    if (!a) return;
    active = OpsAdmin.pages.find(p => p.key === a.dataset.key);
    render();
  });

  main.addEventListener("click", async e => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const fn = OpsAdmin.actions[el.dataset.act];
    if (!fn) return;
    try {
      toast(await fn(el));
      await render();
    } catch (err) {
      toast(err.message);
    }
  });

  root.querySelector("#ops-logout").addEventListener("click", () => { location.href = "/"; });
})();
