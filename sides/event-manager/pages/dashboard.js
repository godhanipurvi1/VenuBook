import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const evs = await api('GET', '/api/manager/events');
  const sold = evs.reduce((s, e) => s + e.sold, 0);
  const inn = evs.reduce((s, e) => s + e.checkedIn, 0);
  const card = (v, l) => '<div class="em-card"><b>' + esc(v) + '</b><span>' + esc(l) + '</span></div>';
  box.innerHTML = '<div class="em-cards">' + card(evs.length, 'Assigned events') + card(sold, 'Tickets sold') + card(inn, 'Checked in') + '</div>' +
    '<div class="em-panel"><h2>Your events</h2>' + (evs.length
      ? '<table><thead><tr><th>EVENT</th><th>DATE</th><th>CHECKED IN</th></tr></thead><tbody>' + evs.map((e) =>
        '<tr><td><button class="em-link" data-id="' + e.id + '">' + esc(e.title) + '</button><div class="em-sub">' + esc(e.city) + '</div></td>' +
        '<td>' + esc(e.date) + ', ' + esc(e.time) + '</td><td>' + e.checkedIn + ' of ' + e.sold + '</td></tr>').join('') + '</tbody></table>'
      : '<p class="em-muted">No events are assigned to you yet. Ask the organiser to assign some.</p>') + '</div>';
  box.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => ctx.go('event-detail', b.dataset.id); });
}
