import { api } from '../api.js';
import { esc, when, wire } from './ui.js';

const DONE = '<span class="em-pill" style="background:#d8f5ec;color:#0f7a57">Done</span>';
const MISSING = '<span class="em-pill bad">Missing</span>';
const ROW = 'display:flex;justify-content:space-between;align-items:center;padding:14px 4px;border-bottom:1px solid #ececf4';

export function render(body, d, t) {
  if (d.closure) {
    body.innerHTML = '<div class="em-panel"><h2>Closure report submitted</h2>' +
      '<p>Submitted ' + esc(when(d.closure.at)) + '. Attendance recorded: <b>' + d.closure.attendance + '</b>.</p>' +
      (d.closure.notes ? '<p>' + esc(d.closure.notes) + '</p>' : '') + '</div>';
    return;
  }

  const tasksOk = d.tasks.length > 0 && d.tasks.every((x) => x.status === 'Completed');
  const incidentsOk = d.incidents.every((i) => i.status === 'Resolved');
  const ready = tasksOk && incidentsOk;

  body.innerHTML = '<div class="em-panel"><h2>Close event operations</h2>' +
    '<div style="' + ROW + '"><span>All tasks completed</span>' + (tasksOk ? DONE : MISSING) + '</div>' +
    '<div style="' + ROW + '"><span>No open incidents</span>' + (incidentsOk ? DONE : MISSING) + '</div>' +
    '<form class="em-stack" novalidate style="margin-top:20px"><label>Closing notes<textarea name="notes" rows="5"></textarea></label>' +
    '<button class="em-btn primary" type="submit"' + (ready ? '' : ' disabled') + '>Submit closure report</button>' +
    '<p class="em-err" hidden></p>' +
    (ready ? '' : '<p class="em-note">Complete the checks above before submitting.</p>') + '</form></div>';

  wire(body.querySelector('form'), (data) => api('POST', t.base + '/closure', data), t.reload);
}
