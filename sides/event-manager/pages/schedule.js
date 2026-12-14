import { api } from '../api.js';
import { esc, fdate, wire, bind } from './ui.js';

export function render(body, d, t) {
  const rows = d.agenda.map((a) => '<tr><td><b>' + esc(a.title) + '</b><div class="em-sub">' + esc(a.location || 'No location') + (a.speaker ? ' &middot; ' + esc(a.speaker) : '') + '</div></td>' +
    '<td>' + esc(fdate(a.date)) + '</td><td>' + esc(a.start) + ' - ' + esc(a.end) + '</td>' +
    '<td class="em-row-actions"><button class="em-btn sm" data-del="' + a.id + '" type="button">Remove</button></td></tr>').join('');
  body.innerHTML = '<div class="em-panel"><h2>Agenda</h2>' +
    (rows ? '<table><thead><tr><th>ITEM</th><th>DATE</th><th>TIME</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="em-muted">No agenda items yet.</p>') +
    '<h2 style="margin-top:20px">Add agenda item</h2><form class="em-grid" novalidate>' +
    '<label>Title<input name="title"></label>' +
    '<label>Date<input name="date" type="date" value="' + esc(d.event.date) + '"></label>' +
    '<label>Start<input name="start" type="time"></label>' +
    '<label>End<input name="end" type="time"></label>' +
    '<label>Location<input name="location" placeholder="Main stage"></label>' +
    '<label>Speaker or performer<input name="speaker"></label>' +
    '<div><button class="em-btn primary" type="submit">Add item</button></div><p class="em-err" hidden></p></form>' +
    '<p class="em-note">Items that overlap in time at the same location trigger a warning before they are saved.</p></div>';
  wire(body.querySelector('form'), async (data) => {
    try { await api('POST', t.base + '/agenda', data); }
    catch (ex) {
      if (ex.status !== 409) throw ex;
      if (!confirm(ex.message + ' Save anyway?')) return false;
      await api('POST', t.base + '/agenda', Object.assign({}, data, { force: true }));
    }
  }, t.reload);
  bind(body, '[data-del]', t, (b) => api('DELETE', t.base + '/agenda/' + b.dataset.del));
}
