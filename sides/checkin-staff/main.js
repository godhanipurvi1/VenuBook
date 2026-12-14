const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const at = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

async function api(method, path, body) {
  const res = await fetch(path, { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) { const e = new Error((data && data.error) || 'Request failed (' + res.status + ').'); e.status = res.status; throw e; }
  return data;
}

const CSS = `
.ck-root{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b1b2f;min-height:100vh;background:#f4f4f8;padding:24px 16px}
.ck-root *{box-sizing:border-box}
.ck-wrap{max-width:640px;margin:0 auto}
.ck-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
.ck-brand{font-size:24px;font-weight:800;color:#4b36c4}
.ck-brand small{display:block;font-size:12px;letter-spacing:.12em;color:#5b5b73;font-weight:600}
.ck-panel{background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:20px;margin-bottom:18px}
.ck-panel h2{margin:0 0 12px;font-size:18px}
.ck-root input{width:100%;padding:14px;border:1px solid #d4d4e2;border-radius:10px;font:inherit;font-size:18px;margin-bottom:12px}
.ck-btn{border:1px solid #d4d4e2;background:#fff;border-radius:10px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer}
.ck-btn.primary{background:#4b36c4;border-color:#4b36c4;color:#fff}
.ck-btn:disabled{opacity:.5;cursor:default}
.ck-err{color:#b3261e;margin:10px 0}
.ck-ok{color:#0b6b4d;font-weight:700;margin:10px 0}
.ck-muted{color:#6b6b82}
.ck-big{font-size:22px;font-weight:800;margin:0 0 6px}
.ck-root table{width:100%;border-collapse:collapse}
.ck-root td{padding:10px 6px;border-bottom:1px solid #eeeef5}
`;

export async function mount(container) {
  container.innerHTML = '';
  const style = document.createElement('style'); style.textContent = CSS;
  const root = document.createElement('div'); root.className = 'ck-root';
  container.append(style, root);

  function loginView(note) {
    root.innerHTML = '<div class="ck-wrap"><div class="ck-panel"><h2>Check-in staff sign in</h2>' + (note ? '<p class="ck-muted">' + esc(note) + '</p>' : '') +
      '<form><label>Email</label><input name="email" type="email" autocomplete="off"><label>Password</label><input name="password" type="password" autocomplete="off">' +
      '<p class="ck-err" hidden></p><button class="ck-btn primary" type="submit">Sign in</button></form></div></div>';
    const f = root.querySelector('form');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const err = f.querySelector('.ck-err'); err.hidden = true;
      try { await api('POST', '/api/auth/login', { email: f.email.value.trim(), password: f.password.value }); await start(); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; }
    };
  }

  async function gate(recent) {
    root.innerHTML = '<div class="ck-wrap"><div class="ck-top"><div class="ck-brand">Foyer<small>CHECK-IN</small></div><div><a href="#">&lt; All sides</a> <button class="ck-btn" data-out type="button">Log out</button></div></div>' +
      '<div class="ck-panel"><h2>Booking reference</h2><form class="look"><input name="ref" placeholder="e.g. FY-ABC123" autocomplete="off" autofocus><button class="ck-btn primary" type="submit">Look up</button></form><div class="res"></div></div>' +
      '<div class="ck-panel"><h2>Recent check-ins</h2>' + (recent.length
        ? '<table><tbody>' + recent.map((r) => '<tr><td><b>' + esc(r.ref) + '</b><div class="ck-muted">' + esc(r.event) + '</div></td><td>' + esc(r.attendee) + ' (' + r.qty + ')</td><td>' + esc(at(r.checkedInAt)) + '</td></tr>').join('') + '</tbody></table>'
        : '<p class="ck-muted">No check-ins yet.</p>') + '</div></div>';
    root.querySelector('[data-out]').onclick = async () => { try { await api('POST', '/api/auth/logout'); } catch (_) {} await start(); };
    const form = root.querySelector('.look'), res = root.querySelector('.res');
    form.onsubmit = async (e) => {
      e.preventDefault();
      res.innerHTML = '';
      try {
        const b = await api('GET', '/api/checkin/bookings/' + encodeURIComponent(form.ref.value.trim()));
        const blocked = b.status !== 'Confirmed' || b.refunded || b.checkedInAt;
        const why = b.status !== 'Confirmed' ? 'This booking is cancelled.' : b.refunded ? 'This booking was refunded.' : b.checkedInAt ? 'Already checked in at ' + at(b.checkedInAt) + '.' : '';
        res.innerHTML = '<p class="ck-big">' + esc(b.attendee) + '</p><p class="ck-muted">' + esc(b.event) + ' &middot; ' + b.qty + ' ticket' + (b.qty > 1 ? 's' : '') + '</p>' +
          (why ? '<p class="ck-err">' + esc(why) + '</p>' : '') + '<button class="ck-btn primary" type="button" ' + (blocked ? 'disabled' : '') + '>Check in</button><p class="ck-err" hidden></p>';
        res.querySelector('button').onclick = async () => {
          try { await api('POST', '/api/checkin/bookings/' + encodeURIComponent(b.ref) + '/checkin'); gate(await api('GET', '/api/checkin/recent')); }
          catch (ex) { const er = res.querySelector('.ck-err:last-child'); er.textContent = ex.message; er.hidden = false; }
        };
      } catch (ex) { res.innerHTML = '<p class="ck-err">' + esc(ex.message) + '</p>'; }
    };
  }

  async function start() {
    try { gate(await api('GET', '/api/checkin/recent')); }
    catch (e) {
      if (e.status === 401) loginView('');
      else if (e.status === 403) loginView('This account is not check-in staff. Sign in with a staff account.');
      else root.innerHTML = '<p class="ck-err" style="padding:24px">' + esc(e.message) + '</p>';
    }
  }
  await start();
}
