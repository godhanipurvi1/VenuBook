import { esc } from './ui.js';

export function checks(d) {
  return [
    { label: 'Tasks: at least one task, and all tasks completed', ok: d.tasks.length > 0 && d.tasks.every((t) => t.status === 'Completed') },
    { label: 'Schedule: at least one agenda item', ok: d.agenda.length > 0 },
    { label: 'Team: at least one team member assigned', ok: d.team.length > 0 },
    { label: 'Check-in: at least one staff member on a counter', ok: d.staff.length > 0 },
    { label: 'Incidents: none open', ok: d.incidents.every((i) => i.status === 'Resolved') },
  ];
}

export function percent(d) {
  const c = checks(d);
  return Math.round((c.filter((x) => x.ok).length / c.length) * 100);
}

export function bar(pct) {
  return '<div style="height:10px;background:#ebe8fb;border-radius:6px;margin:12px 0 18px;overflow:hidden">' +
    '<div style="height:100%;width:' + pct + '%;background:#4b36c4"></div></div>';
}

const DONE = '<span class="em-pill" style="background:#d8f5ec;color:#0f7a57">Done</span>';
const MISSING = '<span class="em-pill bad">Missing</span>';
const ROW = 'display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 4px;border-bottom:1px solid #ececf4';

export function render(body, d) {
  const pct = percent(d);
  body.innerHTML = '<div class="em-panel"><h2>Readiness: ' + pct + '%</h2>' + bar(pct) +
    checks(d).map((x) => '<div style="' + ROW + '"><span>' + esc(x.label) + '</span>' + (x.ok ? DONE : MISSING) + '</div>').join('') +
    '<p class="em-note">Readiness is calculated from the tasks, agenda, team, check-in staff and incidents. It cannot be set by a button. If your organisation requires final approval, an authorised reviewer gives it.</p></div>';
}
