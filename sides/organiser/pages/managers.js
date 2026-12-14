import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const d = await api('GET', '/api/organiser/managers');
  if (!d.managers.length) { box.innerHTML = '<div class="og-panel"><p class="og-muted">No Event Manager accounts exist yet. Ask a Super Admin to create one.</p></div>'; return; }
  box.innerHTML = '<div class="og-panel og-form"><label>Event Manager</label><select class="mgr">' +
    d.managers.map((m) => '<option value="' + m.id + '">' + esc(m.name) + ' (' + esc(m.email) + ')</option>').join('') +
    '</select><p class="og-sub">Tick the events this manager can run.</p><div class="list"></div>' +
    '<p class="og-err" hidden></p><button class="og-btn primary save" type="button">Save assignments</button></div>';
  const sel = box.querySelector('.mgr'), list = box.querySelector('.list');
  const draw = () => {
    const on = new Set(d.assigned.filter((a) => a.managerId === Number(sel.value)).map((a) => a.eventId));
    list.innerHTML = d.events.length
      ? '<table><thead><tr><th>EVENT</th><th>STATUS</th><th>ASSIGNED</th></tr></thead><tbody>' + d.events.map((e) =>
        '<tr><td>' + esc(e.title) + '</td><td>' + esc(e.status) + '</td><td><input type="checkbox" value="' + e.id + '"' + (on.has(e.id) ? ' checked' : '') + ' style="width:auto"></td></tr>').join('') + '</tbody></table>'
      : '<p class="og-muted">Create an event first.</p>';
  };
  sel.onchange = draw; draw();
  box.querySelector('.save').onclick = async () => {
    const err = box.querySelector('.og-err'); err.hidden = true;
    const ids = [...list.querySelectorAll('input:checked')].map((c) => Number(c.value));
    try {
      await api('PUT', '/api/organiser/managers/' + sel.value + '/assignments', { eventIds: ids });
      d.assigned = d.assigned.filter((a) => a.managerId !== Number(sel.value)).concat(ids.map((eventId) => ({ managerId: Number(sel.value), eventId })));
      ctx.toast('Assignments saved.');
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
