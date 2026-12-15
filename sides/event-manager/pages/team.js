import { api } from '../api.js';
import { esc, options, wire, bind } from './ui.js';
import { bar } from './readiness.js';

export function render(body, d, t) {
  const sold = d.event.sold, checked = d.event.checkedIn;
  const left = Math.max(0, sold - checked);
  const pct = sold ? Math.round((checked / sold) * 100) : 0;

  const team = d.team.length
    ? '<table><thead><tr><th>NAME</th><th>ROLE</th><th>SHIFT</th><th></th></tr></thead><tbody>' +
      d.team.map((m) => '<tr><td><b>' + esc(m.name) + '</b></td><td>' + esc(m.role) + '</td><td>' + esc(m.shift) +
        '</td><td class="em-row-actions"><button class="em-btn sm" data-team="' + m.id + '" type="button">Remove</button></td></tr>').join('') +
      '</tbody></table>'
    : '<p class="em-muted">No team members yet.</p>';

  const staff = d.staff.length
    ? '<table><thead><tr><th>STAFF</th><th>COUNTER</th><th></th></tr></thead><tbody>' +
      d.staff.map((s) => '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.counter) +
        '</td><td class="em-row-actions"><button class="em-btn sm" data-staff="' + s.id + '" type="button">Remove</button></td></tr>').join('') +
      '</tbody></table>'
    : '<p class="em-muted">No check-in staff assigned yet.</p>';

  body.innerHTML = '<div class="em-two">' +
    '<div class="em-panel"><h2>Event team</h2>' + team +
      '<h2 style="margin-top:20px">Add team member</h2><form class="em-stack" novalidate>' +
      '<label>Name<input name="name"></label>' +
      '<label>Role<select name="role">' + options(d.options.roles) + '</select></label>' +
      '<label>Shift<input name="shift" placeholder="16:00 to 23:00"></label>' +
      '<button class="em-btn primary" type="submit">Add team member</button><p class="em-err" hidden></p></form></div>' +
    '<div class="em-panel"><h2>Check-in staff and counters</h2>' +
      '<p>Checked in: <b>' + checked + '</b> of ' + sold + ' valid tickets (' + left + ' remaining)</p>' + bar(pct) +
      staff +
      '<h2 style="margin-top:20px">Assign staff to a counter</h2><form class="em-stack" novalidate>' +
      '<label>Staff name<input name="name"></label>' +
      '<label>Counter<input name="counter" placeholder="Counter 1"></label>' +
      '<button class="em-btn primary" type="submit">Assign to counter</button><p class="em-err" hidden></p></form>' +
      '<p class="em-note">Staff scan tickets on the public check-in page. Scans are validated there, so duplicate entries are blocked. Assign at least one counter before the event.</p></div>' +
    '</div>';

  const forms = body.querySelectorAll('form');
  wire(forms[0], (data) => api('POST', t.base + '/team', data), t.reload);
  wire(forms[1], (data) => api('POST', t.base + '/staff', data), t.reload);
  bind(body, '[data-team]', t, (b) => api('DELETE', t.base + '/team/' + b.dataset.team));
  bind(body, '[data-staff]', t, (b) => api('DELETE', t.base + '/staff/' + b.dataset.staff));
}
