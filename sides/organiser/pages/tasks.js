import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const d = await api('GET', '/api/organiser/tasks');
  const rows = d.tasks.map((t) => '<tr><td><b>' + esc(t.title) + '</b><div class="og-sub">' + esc(t.event) + '</div></td><td>' + esc(t.assignee) + '</td><td>' + esc(t.due || '-') + '</td><td>' + esc(t.status) + '</td></tr>').join('');
  box.innerHTML = '<div class="og-panel og-form"><h2>New task</h2>' + (d.staff.length && d.events.length
    ? '<form><label>Event</label><select name="eventId">' + d.events.map((e) => '<option value="' + e.id + '">' + esc(e.title) + '</option>').join('') + '</select>' +
      '<label>Assign to</label><select name="assigneeId">' + d.staff.map((s) => '<option value="' + s.id + '">' + esc(s.name) + ' (' + esc(s.email) + ')</option>').join('') + '</select>' +
      '<label>Title</label><input name="title"><label>Details</label><textarea name="details" rows="3"></textarea><label>Due date</label><input name="due" type="date">' +
      '<p class="og-err" hidden></p><button class="og-btn primary" type="submit">Create task</button></form>'
    : '<p class="og-muted">You need at least one event and one staff member before creating tasks.</p>') + '</div>' +
    '<div class="og-panel"><h2>All tasks</h2>' + (rows ? '<table><thead><tr><th>TASK</th><th>ASSIGNED TO</th><th>DUE</th><th>STATUS</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="og-muted">No tasks yet.</p>') + '</div>';
  const f = box.querySelector('form');
  if (f) f.onsubmit = async (e) => {
    e.preventDefault();
    const err = f.querySelector('.og-err'); err.hidden = true;
    try {
      await api('POST', '/api/organiser/tasks', { eventId: Number(f.eventId.value), assigneeId: Number(f.assigneeId.value), title: f.title.value, details: f.details.value, due: f.due.value });
      ctx.toast('Task created.');
      await render(box, ctx);
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
