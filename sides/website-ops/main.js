(function () {
  "use strict";
  if (window.OpsAdmin) return;

  const PAGE_DIR = "/sides/website-ops/pages/";
  const PAGE_FILES = ["dashboard", "organisers", "bookings", "events", "faqs", "activity", "profile"];

  const CSS = `
#ops-admin{position:fixed;inset:0;display:flex;background:#f4f4f8;color:#1d1f3b;font:15px "Segoe UI",system-ui,Arial,sans-serif;z-index:9999;text-align:left;overflow:auto}
#ops-admin *{box-sizing:border-box}
#ops-admin aside{width:290px;flex-shrink:0;background:#fff;border-right:1px solid #e3e3ec;display:flex;flex-direction:column;padding:28px 18px}
#ops-admin .brand{font-size:30px;font-weight:700;color:#5141c1;padding:0 8px;line-height:1}
#ops-admin .sub{font-size:12px;color:#6b6f85;letter-spacing:.06em;padding:8px 8px 28px}
#ops-admin nav a{display:block;padding:13px 15px;border-radius:8px;color:#1d1f3b;text-decoration:none;font-size:16px;margin-bottom:4px;cursor:pointer}
#ops-admin nav a:hover{background:#f6f6fb}
#ops-admin nav a.on{background:#ebe8fb;color:#5141c1;font-weight:600}
#ops-admin .out{margin-top:auto}
#ops-admin main{flex:1;overflow:auto;padding:26px 36px 40px;min-width:0}
#ops-admin.center{justify-content:center;align-items:flex-start}
#ops-admin .login{width:380px;margin-top:80px;background:#fff;border:1px solid #e3e3ec;border-radius:10px;padding:28px}
#ops-admin .login h3{margin:18px 0 14px;font-size:18px}
#ops-admin .err{color:#c0262c;margin:12px 0;font-size:14px}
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

  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement("div");
  root.id = "ops-admin";
  document.body.appendChild(root);

  let me = null;
  let active = null;
  let pagesLoaded = false;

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
    return !!me && me.permissions.some(p => p.name === perm && p.granted);
  }
  function activityTable(rows) {
    return rows.length
      ? `<table><tr><th>When</th><th>Action</th><th>Target</th></tr>${rows.map(r => `<tr><td>${fmtTime(r.at)}</td><td>${esc(r.action)}</td><td>${esc(r.target)}</td></tr>`).join("")}</table>`
      : `<p>No activity yet.</p>`;
  }

  // Every request goes through here so errors carry the HTTP status.
  async function request(url, body, method) {
    const res = await fetch(url, {
      method: method || (body !== undefined ? "POST" : "GET"),
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || "Something went wrong.");
      err.status = res.status;
      throw err;
    }
    return data;
  }
  const api = (path, body, method) => request("/api/ops" + path, body, method);

  const OpsAdmin = {
    pages: [],
    actions: {},
    get me() { return me; },
    set me(v) { me = v; },
    register(page) {
      OpsAdmin.pages.push(page);
      Object.assign(OpsAdmin.actions, page.actions || {});
    },
    api, esc, fmtTime, fmtDate, money, can, activityTable,
    toast(msg) { toast(msg); },
  };
  window.OpsAdmin = OpsAdmin;

  function toast(msg) {
    let t = root.querySelector("#ops-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "ops-toast";
      t.className = "toast";
      root.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.style.display = "none"), 2600);
  }

  function showLogin(note) {
    root.classList.add("center");
    root.innerHTML = `<div class="login"><div class="brand">Foyer</div><div class="sub">ADMIN \u00B7 OPERATIONS</div>
      <h3>Sign in</h3>${note ? `<p class="note">${esc(note)}</p>` : ""}
      <form id="ops-login">
        <div class="field"><label>Email</label><input name="email" type="email" autocomplete="username"></div>
        <div class="field"><label>Password</label><input name="password" type="password" autocomplete="current-password"></div>
        <p class="err" hidden></p>
        <button class="btn pri" type="submit">Sign in</button>
      </form></div>`;
  }

  function showShell() {
    root.classList.remove("center");
    root.innerHTML = `<aside>
        <div class="brand">Foyer</div>
        <div class="sub">ADMIN \u00B7 OPERATIONS</div>
        <nav id="ops-nav"></nav>
        <div class="out"><button class="btn" id="ops-logout">Log out</button></div>
      </aside>
      <main id="ops-main"></main>
      <div class="toast" id="ops-toast"></div>`;
  }

  function renderNav() {
    const nav = root.querySelector("#ops-nav");
    if (!nav) return;
    nav.innerHTML = OpsAdmin.pages.map(p =>
      `<a data-key="${p.key}" class="${p === active ? "on" : ""}">${p.label}</a>`).join("");
  }

  async function render() {
    renderNav();
    const main = root.querySelector("#ops-main");
    if (!main || !active) return;
    try {
      const html = await active.render();
      main.innerHTML = `<div class="crumb">Admin / ${active.title}</div><h1>${active.title}</h1>${html}`;
    } catch (err) {
      if (err.status === 401) return start();
      main.innerHTML = `<div class="card"><h3>This page could not load</h3><p>${esc(err.message)}</p></div>`;
    }
  }

  function loadPage(name) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PAGE_DIR + name + ".js";
      s.onload = resolve;
      s.onerror = () => reject(new Error("Missing page file: " + name + ".js"));
      document.body.appendChild(s);
    });
  }

  // Checks the session first. Shows sign-in unless the user is an admin.
  async function start() {
    try {
      me = await request("/api/ops/me");
      OpsAdmin.me = me;
    } catch (err) {
      me = null;
      OpsAdmin.me = null;
      if (err.status === 401) return showLogin("Sign in with an admin account to open the admin console.");
      if (err.status === 403) return showLogin("This account is not an admin. Sign in with an admin account.");
      return showLogin(err.message);
    }

    if (!pagesLoaded) {
      try {
        for (const f of PAGE_FILES) await loadPage(f);
        pagesLoaded = true;
      } catch (err) {
        showShell();
        root.querySelector("#ops-main").innerHTML = `<div class="card">${esc(err.message)}</div>`;
        return;
      }
    }

    showShell();
    if (!active) active = OpsAdmin.pages[0];
    render();
  }

  root.addEventListener("submit", async e => {
    if (e.target.id !== "ops-login") return;
    e.preventDefault();
    const form = e.target;
    const err = form.querySelector(".err");
    err.hidden = true;
    try {
      await request("/api/auth/login", { email: form.email.value.trim(), password: form.password.value });
      await start();
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    }
  });

  root.addEventListener("click", async e => {
    const nav = e.target.closest("#ops-nav [data-key]");
    if (nav) {
      active = OpsAdmin.pages.find(p => p.key === nav.dataset.key) || active;
      return render();
    }

    if (e.target.closest("#ops-logout")) {
      try { await request("/api/auth/logout", {}, "POST"); } catch (_) {}
      return start();
    }

    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const fn = OpsAdmin.actions[el.dataset.act];
    if (!fn) return;
    try {
      toast(await fn(el));
      await render();
    } catch (err) {
      if (err.status === 401) return start();
      toast(err.message);
    }
  });

  start();
})();
