import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const e = await api('GET', '/api/manager/events/' + encodeURIComponent(ctx.arg));
  const pct = e.seats ? Math.min(100, Math.round(e.sold * 100 / e.seats)) : 0;
  box.innerHTML = '<div class="em-panel"><h2>' + esc(e.title) + '</h2><dl class="em-facts">' +
    '<dt>Category</dt><dd>' + esc(e.category) + '</dd><dt>When</dt><dd>' + esc(e.date) + ', ' + esc(e.time) + '</dd>' +
    '<dt>Venue</dt><dd>' + esc(e.venue) + ', ' + esc(e.city) + '</dd><dt>Status</dt><dd><span class="em-pill">' + esc(e.status) + '</span></dd>' +
    '<dt>Tickets sold</dt><dd>' + e.sold + ' of ' + e.seats + '<div class="em-bar"><i style="width:' + pct + '%"></i></div></dd>' +
    '<dt>Checked in</dt><dd>' + e.checkedIn + '</dd>' +
    '<dt>About</dt><dd>' + esc(e.description || 'No description.') + '</dd></dl>' +
    '<p style="margin-top:18px"><button class="em-btn" type="button">Back to events</button></p></div>';
  box.querySelector('.em-btn').onclick = () => ctx.go('events');
}
