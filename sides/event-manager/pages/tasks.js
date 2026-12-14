import { api } from '../api.js';
import { esc, fdate, pill, options, wire, bind } from './ui.js';

const NEXT = { 'Not started': ['In progress', 'Start'], 'In progress': ['Completed', 'Complete'], 'Completed': ['In progress', 'Reopen'] };

export function render(body, d, t) {
  const rows = d.tasks.map((x) => {
    const late = x.status !== 'Completed' && x.due && x.due < d.today;
    const n = NEXT[x.status];
    return '<tr><td><b>' + esc(x.title) + '</b><div class="em-sub">' + esc(x.dept) + ' &middot; ' + esc(x.assignee || 'Unassigned') + '</div></td>' +
      '<td>' + esc(x.priority) + '</td><td>' + esc(x.due ? fdate(x.due) : '-') + '</td><td>' + (late ? pill('Overdue') + ' ' : '') + pill(x.status) + '</td>' +
      '<td class="em-row-actions"><button class="em-btn sm" data-next="' + x.id + '" data-to="' + n[0] + '" type="button">' + n[1] + '</button>' +
      '<button class="em-btn sm" data-del="' + x.id + '" type="button">Remove</button></td></tr>';
  }).join('');
  body.innerHTML = '<div class="em-panel"><h2>Tasks and checklist</h2>' +
    (rows ? '<table><thead><tr><th>TASK</th><th>PRIORITY</th><th>DUE</th><th>STATUS</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="em-muted">No tasks yet.</p>') +
    '<h2 style="margin-top:20px">Add task</h2><form class="em-grid" novalidate>' +
    '<label>Task<input name="title"></label>' +
    '<label>Department<select name="dept">' + options(d.options.depts) + '</select></label>' +
    '<label>Assignee<input name="assignee" placeholder="Name"></label>' +
    '<label>Priority<select name="priority">' + options(d.options.taskPriorities, 'Medium') + '</select></label>' +
    '<label>Due date<input name="due" type="date" value="' + esc(d.event.date) + '"></label>' +
    '<div><button class="em-btn primary" type="submit">Add task</button></div><p class="em-err" hidden></p></form></div>';
  wire(body.querySelector('form'), (data) => api('POST', t.base + '/tasks', data), t.reload);
  bind(body, '[data-next]', t, (b) => api('PUT', t.base + '/tasks/' + b.dataset.next + '/status', { status: b.dataset.to }));
  bind(body, '[data-del]', t, (b) => api('DELETE', t.base + '/tasks/' + b.dataset.del));
}
