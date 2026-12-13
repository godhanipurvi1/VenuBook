const ROLES = ['customer', 'staff', 'admin'];
const STATUSES = ['active', 'suspended'];

async function call(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
  return data;
}

export async function render(el) {
  const msg = document.createElement('p');
  msg.style.color = '#b00';
  const table = document.createElement('table');
  table.style.cssText = 'width:100%;border-collapse:collapse';
  el.append(msg, table);

  async function load() {
    msg.textContent = '';
    const users = await call('GET', '/api/admin/users');
    table.innerHTML = '';
    const head = table.insertRow();
    ['Name', 'Email', 'Role', 'Status'].forEach(t => {
      const th = document.createElement('th');
      th.style.cssText = 'text-align:left;padding:8px;border-bottom:1px solid #ccc';
      th.textContent = t;
      head.appendChild(th);
    });
    users.forEach(u => {
      const row = table.insertRow();
      const cell = (content) => {
        const td = row.insertCell();
        td.style.cssText = 'padding:8px;border-bottom:1px solid #eee';
        if (typeof content === 'string') td.textContent = content;
        else td.appendChild(content);
        return td;
      };
      cell(u.name || '-');
      cell(u.email);

      const roleSel = document.createElement('select');
      ROLES.forEach(r => {
        const o = document.createElement('option');
        o.value = r; o.textContent = r;
        if (r === u.role) o.selected = true;
        roleSel.appendChild(o);
      });
      roleSel.onchange = async () => {
        try { await call('PATCH', `/api/admin/users/${u.id}/role`, { role: roleSel.value }); }
        catch (e) { msg.textContent = e.message; load(); }
      };
      cell(roleSel);

      const statusSel = document.createElement('select');
      STATUSES.forEach(s => {
        const o = document.createElement('option');
        o.value = s; o.textContent = s;
        if (s === (u.status || 'active')) o.selected = true;
        statusSel.appendChild(o);
      });
      statusSel.onchange = async () => {
        try { await call('PATCH', `/api/admin/users/${u.id}/status`, { status: statusSel.value }); }
        catch (e) { msg.textContent = e.message; load(); }
      };
      cell(statusSel);
    });
  }

  await load();
}
