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

function field(labelText, control) {
  const l = document.createElement('label');
  l.textContent = labelText;
  l.appendChild(control);
  return l;
}

function input(type, placeholder) {
  const i = document.createElement('input');
  i.type = type;
  i.placeholder = placeholder;
  return i;
}

function select(options, current) {
  const s = document.createElement('select');
  options.forEach(v => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    if (v === current) o.selected = true;
    s.appendChild(o);
  });
  return s;
}

export async function render(el) {
  const msg = document.createElement('p');
  msg.className = 'err';

  const form = document.createElement('div');
  form.className = 'form-grid';
  const nameI = input('text', 'Full name');
  const emailI = input('email', 'name@example.com');
  const passI = input('password', 'At least 8 characters');
  const roleS = select(ROLES, 'customer');
  const addBtn = document.createElement('button');
  addBtn.className = 'btn teal';
  addBtn.type = 'button';
  addBtn.textContent = 'Add user';
  form.append(
    field('Name', nameI),
    field('Email', emailI),
    field('Password', passI),
    field('Role', roleS),
    addBtn
  );

  const table = document.createElement('table');
  const tw = document.createElement('div');
  tw.className = 'tw';
  tw.appendChild(table);

  el.append(form, msg, tw);

  async function load() {
    const users = await call('GET', '/api/admin/users');
    table.innerHTML = '';
    const head = table.createTHead().insertRow();
    ['Name', 'Email', 'Role', 'Status'].forEach(t => {
      const th = document.createElement('th');
      th.textContent = t;
      head.appendChild(th);
    });
    const body = table.createTBody();
    users.forEach(u => {
      const row = body.insertRow();
      const cell = (content) => {
        const td = row.insertCell();
        if (typeof content === 'string') td.textContent = content;
        else td.appendChild(content);
      };
      cell(u.name || '-');
      cell(u.email);

      const rs = select(ROLES, u.role);
      rs.onchange = async () => {
        try { await call('PATCH', '/api/admin/users/' + u.id + '/role', { role: rs.value }); msg.className = 'ok'; msg.textContent = 'Role saved.'; }
        catch (e) { msg.className = 'err'; msg.textContent = e.message; }
        load();
      };
      cell(rs);

      const ss = select(STATUSES, u.status || 'active');
      ss.onchange = async () => {
        try { await call('PATCH', '/api/admin/users/' + u.id + '/status', { status: ss.value }); msg.className = 'ok'; msg.textContent = 'Status saved.'; }
        catch (e) { msg.className = 'err'; msg.textContent = e.message; }
        load();
      };
      cell(ss);
    });
  }

  addBtn.onclick = async () => {
    try {
      await call('POST', '/api/admin/users', { name: nameI.value.trim(), email: emailI.value.trim(), password: passI.value, role: roleS.value });
      nameI.value = ''; emailI.value = ''; passI.value = '';
      msg.className = 'ok'; msg.textContent = 'User added.';
      load();
    } catch (e) { msg.className = 'err'; msg.textContent = e.message; }
  };

  await load();
}
