import { api, esc } from '../api.js';

export async function render(box) {
  const rows = await api('GET', '/api/organiser/activity');
  const body = rows.map((a) =>
    '<tr><td>' + esc(new Date(a.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })) +
    '</td><td>' + esc(a.action) + '</td><td>' + esc(a.targetType + ' ' + a.targetId) + '</td></tr>').join('');
  box.innerHTML = '<div class="og-panel">' + (body
    ? '<table><thead><tr><th>WHEN</th><th>ACTION</th><th>TARGET</th></tr></thead><tbody>' + body + '</tbody></table><p class="og-sub">Your 100 most recent actions.</p>'
    : '<p class="og-muted">No activity yet.</p>') + '</div>';
}
