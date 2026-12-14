import { api, esc } from '../api.js';

export async function render(box) {
  const p = await api('GET', '/api/manager/profile');
  const can = [
    'Manage schedule, tasks, team and check-in staff for assigned events',
    'Log and advance incidents',
    'Submit change requests and closure reports',
    'Not included: publishing, cancelling, refunds, payouts and platform settings'
  ];
  box.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;align-items:start">' +
    '<div class="em-panel"><h2>Your account</h2><dl class="em-facts"><dt>Name</dt><dd>' + esc(p.name) + '</dd><dt>Email</dt><dd>' + esc(p.email) + '</dd><dt>Assigned events</dt><dd>' + p.assigned + '</dd></dl>' +
    '<p class="em-muted" style="margin-top:16px">You see only events assigned to you. Assignments are made by an Admin or Organizer.</p></div>' +
    '<div class="em-panel"><h2>What you can do</h2><ul style="margin:0;padding-left:20px;line-height:1.8">' + can.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></div></div>';
}
