async function call(method, path, body) {
  const res = await fetch(path, {
    method,
    credentials: 'include',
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
  const main = document.createElement('div');
  main.textContent = text;
  td.appendChild(main);
  if (sub) {
    const s = document.createElement('div');
    s.textContent = sub;
    s.style.opacity = '0.7';
    s.style.fontSize = '13px';
    td.appendChild(s);
  }
  tr.appendChild(td);
  return td;
}

export async function render(box) {
  async function load() {
    box.textContent = 'Loading...';
    const list = await call('GET', '/api/admin/events/pending');
    box.textContent = '';

    const note = document.createElement('p');
    note.textContent = 'Events submitted by organisers wait here. Approving publishes the event to the public catalogue. Rejecting sends it back to the organiser as a draft with your reason.';
    box.appendChild(note);

    const msg = document.createElement('p');
    msg.style.color = '#b3261e';
    msg.hidden = true;
    box.appendChild(msg);

    if (!list.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Nothing is waiting for approval.';
      box.appendChild(empty);
      return;
    }

    const wrap = document.createElement('div');
    wrap.style.overflowX = 'auto';
    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    const head = document.createElement('tr');
    ['Event', 'Organiser', 'Date', 'Price', 'Seats', ''].forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h;
      th.style.textAlign = 'left';
      th.style.padding = '8px';
      head.appendChild(th);
    });
    table.appendChild(head);

    list.forEach((e) => {
      const tr = document.createElement('tr');
      tr.style.borderTop = '1px solid rgba(128,128,128,.25)';
      cell(tr, e.title, e.category + ' \u00b7 ' + e.city + ' \u00b7 ' + e.venue);
      cell(tr, e.organiser || 'User #' + e.organiser_user_id);
      cell(tr, e.date + ' ' + e.time);
      cell(tr, e.price ? '\u20b9' + Number(e.price).toLocaleString('en-IN') : 'Free');
      cell(tr, String(e.seats));
      const actions = cell(tr, '');
      actions.firstChild.remove();

      const approve = document.createElement('button');
      approve.type = 'button';
      approve.className = 'btn sm';
      approve.textContent = 'Approve';
      const reject = document.createElement('button');
      reject.type = 'button';
      reject.className = 'btn ghost sm';
      reject.textContent = 'Reject';
      reject.style.marginLeft = '8px';

      approve.onclick = async () => {
        if (!confirm('Publish "' + e.title + '" to the public catalogue?')) return;
        approve.disabled = reject.disabled = true;
        try { await call('POST', '/api/admin/events/' + e.id + '/approve'); await load(); }
        catch (err) { msg.textContent = err.message; msg.hidden = false; approve.disabled = reject.disabled = false; }
      };
      reject.onclick = async () => {
        const reason = prompt('Reason for rejecting "' + e.title + '" (the organiser will see this):');
        if (reason === null) return;
        approve.disabled = reject.disabled = true;
        try { await call('POST', '/api/admin/events/' + e.id + '/reject', { reason }); await load(); }
        catch (err) { msg.textContent = err.message; msg.hidden = false; approve.disabled = reject.disabled = false; }
      };
      actions.append(approve, reject);
      table.appendChild(tr);
    });
    wrap.appendChild(table);
    box.appendChild(wrap);
  }
  await load();
}
