import { api, esc } from './api.js';

const CSS = `
.em-root{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b1b2f;min-height:100vh;background:#f4f4f8}
.em-root *{box-sizing:border-box}
.em-shell{display:flex;min-height:100vh}
.em-root aside{width:250px;flex:none;background:#fff;border-right:1px solid #e6e6ef;padding:24px 16px;display:flex;flex-direction:column;gap:8px}
.em-brand{font-size:26px;font-weight:800;color:#4b36c4;padding:0 8px}
.em-brand small{display:block;font-size:12px;letter-spacing:.12em;color:#5b5b73;font-weight:600}
.em-root nav{display:flex;flex-direction:column;gap:4px;margin-top:20px}
.em-root nav button{text-align:left;border:0;background:none;padding:12px 14px;border-radius:10px;font:inherit;font-weight:600;color:#1b1b2f;cursor:pointer}
.em-root nav button.on{background:#e9e6fb;color:#4b36c4}
.em-foot{margin-top:auto;display:flex;flex-direction:column;gap:10px;padding:8px}
.em-foot a{color:#4b36c4}
.em-root main{flex:1;padding:32px 40px;min-width:0}
.em-root h1{font-size:30px;margin:0 0 24px}
.em-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;margin-bottom:24px}
.em-card,.em-panel{background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:20px}
.em-card b{display:block;font-size:28px;margin-bottom:6px}
.em-card span{color:#5b5b73}
.em-panel{margin-bottom:24px;overflow-x:auto}
.em-panel h2{margin:0 0 14px;font-size:20px}
.em-root table{width:100%;border-collapse:collapse}
.em-root th{text-align:left;font-size:12px;letter-spacing:.08em;color:#6b6b82;padding:10px 8px;border-bottom:1px solid #e6e6ef}
.em-root td{padding:14px 8px;border-bottom:1px solid #eeeef5;vertical-align:middle}
.em-sub{color:#5b5b73;font-size:14px}
.em-muted{color:#6b6b82}
.em-pill{display:inline-block;padding:3px 12px;border-radius:99px;font-size:13px;font-weight:700;background:#d6f5ea;color:#0b6b4d}
.em-btn{border:1px solid #d4d4e2;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer}
.em-btn.primary{background:#4b36c4;border-color:#4b36c4;color:#fff}
.em-link{background:none;border:0;padding:0;font:inherit;font-weight:700;color:#4b36c4;cursor:pointer;text-align:left}
.em-err{color:#b3261e;margin:12px 0}
.em-form label{display:block;font-weight:600;margin:14px 0 6px}
.em-form input{width:100%;padding:12px 14px;border:1px solid #d4d4e2;border-radius:10px;font:inherit;background:#fff}
.em-login{max-width:380px;margin:80px auto;background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:28px}
.em-bar{height:10px;background:#eeeef5;border-radius:99px;overflow:hidden;margin:8px 0}
.em-bar i{display:block;height:100%;background:#4b36c4}
.em-facts{display:grid;grid-template-columns:140px 1fr;gap:10px 16px;margin:0}
.em-facts dt{color:#6b6b82;font-weight:600}
.em-facts dd{margin:0}
.em-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#1b1b2f;color:#fff;padding:12px 20px;border-radius:10px;z-index:99;max-width:90vw}
`;

const NAV = [['dashboard', 'Dashboard'], ['events', 'My assigned events'], ['profile', 'Profile']];
const LOADERS = {
  dashboard: () => import('./pages/dashboard.js'),
  events: () => import('./pages/events.js'),
  profile: () => import('./pages/profile.js'),
  'event-detail': () => import('./pages/event-detail.js')
};

export async function mount(container) {
  container.innerHTML = '';
  const style = document.createElement('style');
  style.textContent = CSS;
  const root = document.createElement('div');
  root.className = 'em-root';
  container.append(style, root);

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'em-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function loginView(note) {
    root.innerHTML = '<div class="em-login em-form"><h1 style="font-size:24px;margin-bottom:8px">Event Manager sign in</h1>' +
      (note ? '<p class="em-muted">' + esc(note) + '</p>' : '') +
      '<form><label>Email</label><input name="email" type="email" autocomplete="username">' +
      '<label>Password</label><input name="password" type="password" autocomplete="current-password">' +
      '<p class="em-err" hidden></p><button class="em-btn primary" type="submit">Sign in</button></form></div>';
    const form = root.querySelector('form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const err = form.querySelector('.em-err');
      err.hidden = true;
      try {
        await api('POST', '/api/auth/login', { email: form.email.value.trim(), password: form.password.value });
        await start();
      } catch (ex) { err.textContent = ex.message; err.hidden = false; }
    };
  }

  function shell() {
    root.innerHTML = '<div class="em-shell"><aside><div class="em-brand">Foyer<small>EVENT MANAGER</small></div><nav></nav>' +
      '<div class="em-foot"><a href="#">&lt; All sides</a><button class="em-btn" data-out type="button">Log out</button></div></aside>' +
      '<main><h1></h1><div class="em-content"></div></main></div>';
    const nav = root.querySelector('nav');
    NAV.forEach(([key, label]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.dataset.page = key;
      b.onclick = () => go(key);
      nav.appendChild(b);
    });
    root.querySelector('[data-out]').onclick = async () => {
      try { await api('POST', '/api/auth/logout'); } catch (_) {}
      await start();
    };
    go('dashboard');
  }

  async function go(key, arg) {
    const title = key === 'event-detail' ? 'Event workspace' : (NAV.find((n) => n[0] === key) || NAV[0])[1];
    root.querySelector('h1').textContent = title;
    const navKey = key === 'event-detail' ? 'events' : key;
    root.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.page === navKey));
    const box = root.querySelector('.em-content');
    box.innerHTML = '<p class="em-muted">Loading...</p>';
    try {
      const mod = await LOADERS[key]();
      box.innerHTML = '';
      await mod.render(box, { toast, go, arg });
    } catch (e) {
      if (e.status === 401 || e.status === 403) return start();
      box.innerHTML = '<p class="em-err">' + esc(e.message) + '</p>';
    }
  }

  async function start() {
    try {
      await api('GET', '/api/manager/events');
      shell();
    } catch (e) {
      if (e.status === 401) loginView('');
      else if (e.status === 403) loginView('This account is not an Event Manager. Sign in with a manager account.');
      else root.innerHTML = '<p class="em-err" style="padding:24px">' + esc(e.message) + '</p>';
    }
  }

  await start();
}
