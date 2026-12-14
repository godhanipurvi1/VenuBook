const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(method, path, body) {
  const res = await fetch(path, { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) { const e = new Error((data && data.error) || 'Request failed (' + res.status + ').'); e.status = res.status; throw e; }
  return data;
}

const CSS = `
.os-root{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b1b2f;min-height:100vh;background:#f4f4f8}
.os-root *{box-sizing:border-box}
.os-shell{display:flex;min-height:100vh}
.os-root aside{width:250px;flex:none;background:#fff;border-right:1px solid #e6e6ef;padding:24px 16px;display:flex;flex-direction:column;gap:8px}
.os-brand{font-size:26px;font-weight:800;color:#4b36c4;padding:0 8px}
.os-brand small{display:block;font-size:12px;letter-spacing:.12em;color:#5b5b73;font-weight:600}
.os-root nav{display:flex;flex-direction:column;gap:4px;margin-top:20px}
.os-root nav button{text-align:left;border:0;background:none;padding:12px 14px;border-radius:10px;font:inherit;font-weight:600;color:#1b1b2f;cursor:pointer}
.os-root nav button.on{background:#e9e6fb;color:#4b36c4}
.os-foot{margin-top:auto;display:flex;flex-direction:column;gap:10px;padding:8px}
.os-foot a{color:#4b36c4}
.os-root main{flex:1;padding:32px 40px;min-width:0}
.os-root h1{font-size:30px;margin:0 0 24px}
.os-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;margin-bottom:24px}
.os-card,.os-panel{background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:20px}
.os-card b{display:block;font-size:28px;margin-bottom:6px}
.os-card span,.os-sub{color:#5b5b73}
.os-panel{margin-bottom:24px;overflow-x:auto}
.os-panel h2{margin:0 0 14px;font-size:20px}
.os-root table{width:100%;border-collapse:collapse}
.os-root th{text-align:left;font-size:12px;letter-spacing:.08em;color:#6b6b82;padding:10px 8px;border-bottom:1px solid #e6e6ef}
.os-root td{padding:14px 8px;border-bottom:1px solid #eeeef5;vertical-align:middle}
.os-muted{color:#6b6b82}
.os-pill{display:inline-block;padding:3px 12px;border-radius:99px;font-size:13px;font-weight:700;background:#e8e8f0;color:#44445a}
.os-pill.p{background:#fff0cf;color:#7a5200}
.os-pill.d{background:#d6f5ea;color:#0b6b4d}
.os-btn{border:1px solid #d4d4e2;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer;margin:2px 6px 2px 0}
.os-btn.primary{background:#4b36c4;border-color:#4b36c4;color:#fff}
.os-link{background:none;border:0;padding:0;font:inherit;font-weight:700;color:#4b36c4;cursor:pointer;text-align:left}
.os-err{color:#b3261e;margin:12px 0}
.os-form label{display:block;font-weight:600;margin:14px 0 6px}
.os-form input{width:100%;padding:12px 14px;border:1px solid #d4d4e2;border-radius:10px;font:inherit;background:#fff}
.os-login{max-width:380px;margin:80px auto;background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:28px}
.os-facts{display:grid;grid-template-columns:130px 1fr;gap:10px 16px;margin:0}
.os-facts dt{color:#6b6b82;font-weight:600}
.os-facts dd{margin:0}
`;

const NAV = [['dashboard', 'Dashboard'], ['tasks', 'My tasks']];
const pill = (s) => '<span class="os-pill ' + (s === 'Done' ? 'd' : s === 'In progress' ? 'p' : '') + '">' + esc(s) + '</span>';

export async function mount(container) {
  container.innerHTML = '';
  const style = document.createElement('style'); style.textContent = CSS;
  const root = document.createElement('div'); root.className = 'os-root';
  container.append(style, root);

  function loginView(note) {
    root.innerHTML = '<div class="os-login os-form"><h1 style="font-size:24px;margin-bottom:8px">Organizer Staff sign in</h1>' + (note ? '<p class="os-muted">' + esc(note) + '</p>' : '') +
      '<form><label>Email</label><input name="email" type="email" autocomplete="off"><label>Password</label><input name="password" type="password" autocomplete="off">' +
      '<p class="os-err" hidden></p><button class="os-btn primary" type="submit">Sign in</button></form></div>';
    const f = root.querySelector('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const err = f.querySelector('.os-err'); err.hidden = true;
      try { await api('POST', '/api/auth/login', { email: f.email.value.trim(), password: f.password.value }); await start(); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; }
    };
  }

  function shell() {
    root.innerHTML = '<div class="os-shell"><aside><div class="os-brand">Foyer<small>ORGANIZER STAFF</small></div><nav></nav><div class="os-foot"><a href="#">&lt; All sides</a><button class="os-btn" data-out type="button">Log out</button></div></aside><main><h1></h1><div class="os-content"></div></main></div>';
    const nav = root.querySelector('nav');
    NAV.forEach(([k, l]) => { const b = document.createElement('button'); b.textContent = l; b.dataset.page = k; b.onclick = () => go(k); nav.appendChild(b); });
    root.querySelector('[data-out]').onclick = async () => { try { await api('POST', '/api/auth/logout'); } catch (_) {} await start(); };
    go('dashboard');
  }

  async function go(key, arg) {
    root.querySelector('h1').textContent = key === 'task-detail' ? 'Task' : (NAV.find((n) => n[0] === key) || NAV[0])[1];
    const navKey = key === 'task-detail' ? 'tasks' : key;
    root.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.page === navKey));
    const box = root.querySelector('.os-content');
    box.innerHTML = '<p class="os-muted">Loading...</p>';
    try {
      if (key === 'dashboard') await dashboard(box);
      else if (key === 'tasks') await tasks(box);
      else await detail(box, arg);
    } catch (e) {
      if (e.status === 401 || e.status === 403) return start();
      box.innerHTML = '<p class="os-err">' + esc(e.message) + '</p>';
    }
  }

  const taskTable = (list) => '<table><thead><tr><th>TASK</th><th>EVENT</th><th>DUE</th><th>STATUS</th></tr></thead><tbody>' + list.map((t) =>
    '<tr><td><button class="os-link" data-id="' + t.id + '">' + esc(t.title) + '</button></td><td>' + esc(t.event) + '</td><td>' + esc(t.due || '-') + '</td><td>' + pill(t.status) + '</td></tr>').join('') + '</tbody></table>';
  const hookLinks = (box) => box.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => go('task-detail', b.dataset.id); });

  async function dashboard(box) {
    const [s, list] = await Promise.all([api('GET', '/api/staff/summary'), api('GET', '/api/staff/tasks')]);
    const card = (v, l) => '<div class="os-card"><b>' + v + '</b><span>' + l + '</span></div>';
    const todo = list.filter((t) => t.status !== 'Done').slice(0, 5);
    box.innerHTML = '<div class="os-cards">' + card(s.open, 'Open') + card(s.inProgress, 'In progress') + card(s.done, 'Done') + '</div><div class="os-panel"><h2>Next up</h2>' +
      (todo.length ? taskTable(todo) : '<p class="os-muted">Nothing waiting for you.</p>') + '</div>';
    hookLinks(box);
  }

  async function tasks(box) {
    const list = await api('GET', '/api/staff/tasks');
    box.innerHTML = '<div class="os-panel">' + (list.length ? taskTable(list) : '<p class="os-muted">No tasks are assigned to you yet.</p>') + '</div>';
    hookLinks(box);
  }

  async function detail(box, id) {
    const t = await api('GET', '/api/staff/tasks/' + encodeURIComponent(id));
    box.innerHTML = '<div class="os-panel"><h2>' + esc(t.title) + '</h2><dl class="os-facts"><dt>Event</dt><dd>' + esc(t.event) + '</dd><dt>Venue</dt><dd>' + esc(t.venue) + ', ' + esc(t.city) + '</dd>' +
      '<dt>Event date</dt><dd>' + esc(t.eventDate) + '</dd><dt>Due</dt><dd>' + esc(t.due || 'No due date') + '</dd><dt>Status</dt><dd>' + pill(t.status) + '</dd><dt>Details</dt><dd>' + esc(t.details || 'No details.') + '</dd></dl>' +
      '<p style="margin-top:18px">' + ['Open', 'In progress', 'Done'].map((s) => '<button class="os-btn' + (s === t.status ? ' primary' : '') + '" data-s="' + s + '" type="button"' + (s === t.status ? ' disabled' : '') + '>' + s + '</button>').join('') + '</p><p class="os-err" hidden></p>' +
      '<p><button class="os-btn" data-back type="button">Back to tasks</button></p></div>';
    box.querySelector('[data-back]').onclick = () => go('tasks');
    box.querySelectorAll('[data-s]').forEach((b) => { b.onclick = async () => {
      try { await api('PUT', '/api/staff/tasks/' + encodeURIComponent(id) + '/status', { status: b.dataset.s }); await detail(box, id); }
      catch (ex) { const er = box.querySelector('.os-err'); er.textContent = ex.message; er.hidden = false; }
    }; });
  }

  async function start() {
    try { await api('GET', '/api/staff/summary'); shell(); }
    catch (e) {
      if (e.status === 401) loginView('');
      else if (e.status === 403) loginView('This account is not Organizer Staff. Sign in with a staff account.');
      else root.innerHTML = '<p class="os-err" style="padding:24px">' + esc(e.message) + '</p>';
    }
  }
  await start();
}
