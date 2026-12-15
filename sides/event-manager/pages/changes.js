import { api } from '../api.js';
import { esc, when, pill, options, wire } from './ui.js';

export function render(body, d, t) {
  const list = d.changes.length
    ? d.changes.map((c) => '<div style="padding:14px 0;border-bottom:1px solid #ececf4">' +
        '<div style="display:flex;justify-content:space-between;gap:12px"><b>' + esc(c.type) + '</b>' + pill(c.status) + '</div>' +
        '<div class="em-sub">' + esc(c.proposed) + '</div><div class="em-sub">Reason: ' + esc(c.reason) + '</div>' +
        '<div class="em-sub">' + esc(when(c.at)) + '</div></div>').join('')
    : '<p class="em-muted">No change requests yet.</p>';

  body.innerHTML = '<div class="em-two"><div class="em-panel"><h2>Submitted requests</h2>' + list +
    '<p class="em-note">An Admin, Organizer or Super Admin reviews each request. You cannot cancel or publish the event yourself.</p></div>' +
    '<div class="em-panel"><h2>New request</h2><form class="em-stack" novalidate>' +
    '<label>Type<select name="type">' + options(d.options.changeTypes) + '</select></label>' +
    '<label>Proposed change<textarea name="proposed" rows="4"></textarea></label>' +
    '<label>Reason and operational impact<textarea name="reason" rows="4"></textarea></label>' +
    '<button class="em-btn primary" type="submit">Submit request</button><p class="em-err" hidden></p></form></div></div>';

  wire(body.querySelector('form'), (data) => api('POST', t.base + '/changes', data), t.reload);
}
