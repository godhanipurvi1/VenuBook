import { api } from '../api.js';
import { esc, pill, options, wire, bind } from './ui.js';

const NEXT = { 'Reported': ['In progress', 'Start'], 'In progress': ['Resolved', 'Resolve'], 'Resolved': ['In progress', 'Reopen'] };

export function render(body, d, t) {
  const rows = d.incidents.map((i) => {
    const n = NEXT[i.status];
    return '<tr><td><b>' + esc(i.title) + '</b><div class="em-sub">' + esc(i.category) + '</div></td><td>' + esc(i.priority) +
      '</td><td>' + pill(i.status) + '</td><td class="em-row-actions"><button class="em-btn sm" data-next="' + i.id +
      '" data-to="' + n[0] + '" type="button">' + n[1] + '</button></td></tr>';
  }).join('');

  body.innerHTML = '<div class="em-panel"><h2>Incidents</h2>' +
    '<p class="em-note">For emergencies, follow the venue emergency procedures and contact emergency services first. This panel records issues; it does not replace them.</p>' +
    (rows ? '<table><thead><tr><th>INCIDENT</th><th>PRIORITY</th><th>STATUS</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="em-muted">No incidents recorded.</p>') +
    '<h2 style="margin-top:20px">Report incident</h2><form class="em-grid" novalidate>' +
    '<label>Title<input name="title"></label>' +
    '<label>Category<select name="category">' + options(d.options.categories) + '</select></label>' +
    '<label>Priority<select name="priority">' + options(d.options.incidentPriorities, 'Medium') + '</select></label>' +
    '<div><button class="em-btn primary" type="submit">Report</button></div><p class="em-err" hidden></p></form></div>';

  wire(body.querySelector('form'), (data) => api('POST', t.base + '/incidents', data), t.reload);
  bind(body, '[data-next]', t, (b) => api('PUT', t.base + '/incidents/' + b.dataset.next + '/status', { status: b.dataset.to }));
}
