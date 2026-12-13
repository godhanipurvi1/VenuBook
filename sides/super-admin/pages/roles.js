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
  const roles = await call('GET', '/api/admin/roles');
  const table = document.createElement('table');
  table.style.cssText = 'width:100%;border-collapse:collapse';
  const head = table.createTHead().insertRow();
  ['Role', 'Users', 'Permissions'].forEach(t => {
    const th = document.createElement('th');
    th.style.cssText = 'text-align:left;padding:8px;border-bottom:1px solid #ccc';
    th.textContent = t;
    head.appendChild(th);
  });
  const body = table.createTBody();
  roles.forEach(r => {
    const row = body.insertRow();
    [r.name, String(r.users), r.permissions.join(', ')].forEach(text => {
      const td = row.insertCell();
      td.style.cssText = 'padding:8px;border-bottom:1px solid #eee;vertical-align:top';
      td.textContent = text;
    });
  });
  el.appendChild(table);
}
