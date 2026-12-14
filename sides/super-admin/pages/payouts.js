async function call(method, path, body) {
  const res = await fetch(path, {
    method, credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ').');
  return data;
}

function cell(tr, text, sub) {
  const td = document.createElement('td');
  td.style.padding = '12px 8px';
  td.style.verticalAlign = 'middle';
  const a = document.createElement('div');
  a.textContent = text;
  td.appendChild(a);
  if (sub) { const s = document.createElement('div'); s.textContent = sub; s.style.opacity = '.7'; s.style.fontSize = '13px'; td.appendChild(s); }
  tr.appendChild(td);
  return td;
}

export async function render(box) {
  async function load() {
    box.textContent = 'Loading...';
    const list = await call('GET', '/api/admin/payouts');
    box.textContent = '';
    const note = document.createElement('p');
    note.textContent = 'Organiser payout requests. Approve once you have paid the amount to the account shown. Reject with a reason if it cannot be paid.';
    const msg = document.createElement('p');
    msg.style.color = '#b3261e';
    msg.hidden = true;
    box.append(note, msg);
    if (!list.length) { const p = document.createElement('p'); p.textContent = 'No payout requests yet.'; box.appendChild(p); return; }

    const wrap = document.createElement('div');
    wrap.style.overflowX = 'auto';
    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    const head = document.createElement('tr');
    ['Organiser', 'Amount', 'Account', 'Requested', 'Status', ''].forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h; th.style.textAlign = 'left'; th.style.padding = '8px';
      head.appendChild(th);
    });
    table.appendChild(head);

    list.forEach((p) => {
      const tr = document.createElement('tr');
      tr.style.borderTop = '1px solid rgba(128,128,128,.25)';
      cell(tr, p.organiser || 'Unknown organiser');
      cell(tr, '\u20b9' + Number(p.amount).toLocaleString('en-IN'));
      cell(tr, p.holder, p.bank + ' ending ' + p.last4);
      cell(tr, new Date(p.requestedAt).toLocaleString('en-IN'));
      cell(tr, p.status, p.note || '');
      const actions = cell(tr, '');
      actions.firstChild.remove();
      if (p.status === 'Requested') {
        const ok = document.createElement('button');
        ok.type = 'button'; ok.className = 'btn sm'; ok.textContent = 'Approve (paid)';
        const no = document.createElement('button');
        no.type = 'button'; no.className = 'btn ghost sm'; no.textContent = 'Reject'; no.style.marginLeft = '8px';
        const fail = (err) => { msg.textContent = err.message; msg.hidden = false; ok.disabled = no.disabled = false; };
        ok.onclick = async () => {
          if (!confirm('Mark \u20b9' + p.amount + ' as paid to ' + p.holder + ' (' + p.bank + ' ending ' + p.last4 + ')?')) return;
          ok.disabled = no.disabled = true;
          try { await call('POST', '/api/admin/payouts/' + p.id + '/approve'); await load(); } catch (e) { fail(e); }
        };
        no.onclick = async () => {
          const reason = prompt('Reason for rejecting this payout (the organiser will see it):');
          if (reason === null) return;
          ok.disabled = no.disabled = true;
          try { await call('POST', '/api/admin/payouts/' + p.id + '/reject', { reason }); await load(); } catch (e) { fail(e); }
        };
        actions.append(ok, no);
      }
      table.appendChild(tr);
    });
    wrap.appendChild(table);
    box.appendChild(wrap);
  }
  await load();
}
