export async function render(el) {
  const typeSel = document.createElement('select');
  [['bookings', 'Bookings by status'], ['revenue', 'Revenue by day'], ['users', 'Users by role']].forEach(([v, label]) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    typeSel.appendChild(o);
  });
  const fromI = document.createElement('input');
  fromI.type = 'date';
  const toI = document.createElement('input');
  toI.type = 'date';
  const run = document.createElement('button');
  run.textContent = 'Run report';
  const msg = document.createElement('p');
  msg.style.color = '#b00';
  const out = document.createElement('div');
  el.append(typeSel, ' ', fromI, ' to ', toI, ' ', run, msg, out);

  run.onclick = async () => {
    msg.textContent = '';
    out.innerHTML = '';
    const from = fromI.value ? new Date(fromI.value).getTime() : 0;
    const to = toI.value ? new Date(toI.value).getTime() + 86399999 : Date.now();
    try {
      const res = await fetch('/api/admin/reports?type=' + typeSel.value + '&from=' + from + '&to=' + to, { credentials: 'include' });
      const rows = await res.json().catch(() => []);
      if (!res.ok) throw new Error(rows.error || ('HTTP ' + res.status));
      if (!rows.length) { out.textContent = 'No data for this period.'; return; }
      const table = document.createElement('table');
      table.style.cssText = 'width:100%;border-collapse:collapse;margin-top:12px';
      const cols = Object.keys(rows[0]);
      const head = table.createTHead().insertRow();
      cols.forEach(c => {
        const th = document.createElement('th');
        th.style.cssText = 'text-align:left;padding:8px;border-bottom:1px solid #ccc';
        th.textContent = c;
        head.appendChild(th);
      });
      const body = table.createTBody();
      rows.forEach(r => {
        const row = body.insertRow();
        cols.forEach(c => {
          const td = row.insertCell();
          td.style.cssText = 'padding:8px;border-bottom:1px solid #eee';
          td.textContent = String(r[c]);
        });
      });
      out.appendChild(table);
    } catch (e) {
      msg.textContent = e.message;
    }
  };
}
