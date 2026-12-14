import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const evs = await api('GET', '/api/manager/events');
  box.innerHTML = '<div class="em-panel">' + (evs.length
    ? '<table><thead><tr><th>EVENT</th><th>DATE</th><th>VENUE</th><th>STATUS</th><th>TICKETS SOLD</th><th>OPEN TASKS</th><th>CHECKED IN</th></tr></thead><tbody>' + evs.map((e) =>
      '<tr><td><button class="em-link" data-id="' + e.id + '">' + esc(e.title) + '</button><div class="em-sub">' + esc(e.category) + ' &middot; ' + esc(e.city) + '</div></td>' +
      '<td>' + esc(e.date) + ', ' + esc(e.time) + '</td><td>' + esc(e.venue) + '</td><td><span class="em-pill">' + esc(e.status) + '</span></td>' +
      '<td>' + e.sold + ' of ' + e.seats + '</td><td>' + e.openTasks + '</td><td>' + e.checkedIn + '</td></tr>').join('') + '</tbody></table>'
    : '<p class="em-muted">No events are assigned to you yet.</p>') + '</div>';
  box.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => ctx.go('event-detail', b.dataset.id); });
}
