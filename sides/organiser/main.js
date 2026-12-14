import { api, esc } from './api.js';

const CSS = `
.og-root{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b1b2f;min-height:100vh;background:#f4f4f8}
.og-root *{box-sizing:border-box}
.og-shell{display:flex;min-height:100vh}
.og-root aside{width:250px;flex:none;background:#fff;border-right:1px solid #e6e6ef;padding:24px 16px;display:flex;flex-direction:column;gap:8px}
.og-brand{font-size:26px;font-weight:800;color:#4b36c4;padding:0 8px}
.og-brand small{display:block;font-size:12px;letter-spacing:.12em;color:#5b5b73;font-weight:600}
.og-root nav{display:flex;flex-direction:column;gap:4px;margin-top:20px}
.og-root nav button{text-align:left;border:0;background:none;padding:12px 14px;border-radius:10px;font:inherit;font-weight:600;color:#1b1b2f;cursor:pointer}
.og-root nav button.on{background:#e9e6fb;color:#4b36c4}
.og-root nav .soon{padding:12px 14px;color:#9a9ab0;font-weight:600}
.og-foot{margin-top:auto;display:flex;flex-direction:column;gap:10px;padding:8px}
.og-foot a{color:#4b36c4}
.og-root main{flex:1;padding:32px 40px;min-width:0}
.og-root h1{font-size:30px;margin:0 0 24px}
.og-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;margin-bottom:24px}
.og-card,.og-panel{background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:20px}
.og-card b{display:block;font-size:28px;margin-bottom:6px}
.og-card span{color:#5b5b73}
.og-panel{margin-bottom:24px;overflow-x:auto}
.og-panel h2{margin:0 0 14px;font-size:20px}
.og-root table{width:100%;border-collapse:collapse}
.og-root th{text-align:left;font-size:12px;letter-spacing:.08em;color:#6b6b82;padding:10px 8px;border-bottom:1px solid #e6e6ef}
.og-root td{padding:14px 8px;border-bottom:1px solid #eeeef5;vertical-align:middle}
.og-sub{color:#5b5b73;font-size:14px}
.og-pill{display:inline-block;padding:3px 12px;border-radius:99px;font-size:13px;font-weight:700;background:#d6f5ea;color:#0b6b4d}
.og-pill.draft{background:#e8e8f0;color:#44445a}
.og-pill.pending{background:#fff0cf;color:#7a5200}
.og-pill.paused{background:#ffe3d6;color:#8a3a10}
.og-pill.archived{background:#ececec;color:#666}
.og-btn{border:1px solid #d4d4e2;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer;margin:2px 4px 2px 0}
.og-btn.primary{background:#4b36c4;border-color:#4b36c4;color:#fff}
.og-btn:disabled{opacity:.5;cursor:default}
.og-banner{background:#fff4e5;color:#7a4300;border-radius:10px;padding:12px 16px;margin-bottom:16px}
.og-err{color:#b3261e;margin:12px 0}
.og-muted{color:#6b6b82}
.og-form label{display:block;font-weight:600;margin:14px 0 6px}
.og-form input,.og-form select,.og-form textarea{width:100%;padding:12px 14px;border:1px solid #d4d4e2;border-radius:10px;font:inherit;background:#fff}
.og-form textarea{min-height:110px;resize:vertical}
.og-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0 16px}
.og-login{max-width:380px;margin:80px auto;background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:28px}
.og-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#1b1b2f;color:#fff;padding:12px 20px;border-radius:10px;z-index:99;max-width:90vw}
`;

const NAV = [['dashboard', 'Dashboard'], ['events', 'My events'], ['event-form', 'Create event'], ['bookings', 'Bookings'], ['finance', 'Finance and payouts'], ['profile', 'Business profile'], ['managers', 'Event managers'], ['activity', 'Activity']];
const LOADERS = {
  dashboard: () => import('./pages/dashboard.js'),
  events: () => import('./pages/events.js'),
  'event-form': () => import('./pages/event-form.js'),
  bookings: () => import('./pages/bookings.js'),
  finance: () => import('./pages/finance.js'),
  profile: () => import('./pages/profile.js'),
  managers: () => import('./pages/managers.js'),
  activity: () => import('./pages/activity.js')
};

export async function mount(container) {
  container.innerHTML = '';
  if (!document.getElementById('og-style')) {
    const s = document.createElement('style');
    s.id = 'og-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const root = document.createElement('div');
  root.className = 'og-root';
  container.appendChild(root);

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'og-toast';
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }

  async function logout() {
    try { await api('POST', '/api/auth/logout'); } catch (_) {}
    start();
  }

  function loginView() {
    root.innerHTML = '<form class="og-login og-form"><div class="og-brand">Foyer<small>ORGANIZER</small></div>' +
      '<label>Email</label><input name="email" type="email" required>' +
      '<label>Password</label><input name="password" type="password" required>' +
      '<p class="og-err" hidden></p>' +
      '<button class="og-btn primary" type="submit" style="margin-top:16px">Sign in</button>' +
      '<p><a href="#">&lt; All sides</a></p></form>';
    const form = root.querySelector('form');
    const err = form.querySelector('.og-err');
    form.onsubmit = async (e) => {
      e.preventDefault();
      err.hidden = true;
      try {
        await api('POST', '/api/auth/login', { email: form.email.value.trim(), password: form.password.value });
        start();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    };
  }

  function deniedView() {
    root.innerHTML = '<div class="og-login"><div class="og-brand">Foyer<small>ORGANIZER</small></div>' +
      '<p>This account is not an organiser. Sign in with an organiser account.</p>' +
      '<button class="og-btn primary" type="button">Sign out</button> <a href="#">&lt; All sides</a></div>';
    root.querySelector('button').onclick = logout;
  }

  function shell() {
    root.innerHTML = '<div class="og-shell"><aside><div class="og-brand">Foyer<small>ORGANIZER</small></div><nav></nav>' +
      '<div class="og-foot"><a href="#">&lt; All sides</a><button class="og-btn" type="button" data-act="logout">Log out</button></div></aside><main></main></div>';
    const nav = root.querySelector('nav');
    NAV.forEach(([key, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.page = key;
      b.textContent = label;
      b.onclick = () => show(key);
      nav.appendChild(b);
    });
    const soon = document.createElement('div');
    soon.className = 'og-sub soon';
    soon.textContent = 'Event managers: coming soon';
    nav.appendChild(soon);
    root.querySelector('[data-act="logout"]').onclick = logout;
    show('dashboard');
  }

  async function show(key, arg) {
    const main = root.querySelector('main');
    root.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.page === key));
    main.innerHTML = '';
    const h = document.createElement('h1');
    h.textContent = key === 'event-form' ? (arg ? 'Edit draft' : 'Create event') : NAV.find((n) => n[0] === key)[1];
    const section = document.createElement('section');
    main.append(h, section);
    section.textContent = 'Loading...';
    try {
      const mod = await LOADERS[key]();
      section.textContent = '';
      await mod.render(section, { arg, go: show, toast });
    } catch (e) {
      if (e.status === 401 || e.status === 403) return start();
      section.innerHTML = '<p class="og-err">' + esc(e.message) + '</p>';
    }
  }

  async function start() {
    root.innerHTML = '<p class="og-muted" style="padding:32px">Loading...</p>';
    try {
      await api('GET', '/api/organiser/dashboard');
    } catch (e) {
      if (e.status === 401) return loginView();
      if (e.status === 403) return deniedView();
      root.innerHTML = '<p class="og-err" style="padding:32px">' + esc(e.message) + '</p>';
      return;
    }
    shell();
  }

  start();
}
