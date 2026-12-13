import { api, table, when } from '../common.js';

const LABELS = {
  'user.create': 'Created user',
  'user.update': 'Edited user',
  'user.role.update': 'Changed role',
  'user.status.update': 'Changed status',
  'settings.update': 'Changed settings',
  'booking.refund': 'Refund completed',
  'application.update': 'Application updated',
  'coupon.create': 'Created coupon',
  'coupon.update': 'Updated coupon',
  'coupon.delete': 'Deleted coupon'
};

export async function render(el) {
  const rows = await api('GET', '/api/admin/audit-log?limit=100');
  el.append(table(['When', 'Actor', 'Action', 'Target'], rows.map(r => [
    when(r.created_at),
    'User #' + r.actor_id,
    LABELS[r.action] || r.action,
    r.target_type + ' ' + (r.target_id || '')
  ]), 'No admin actions recorded yet.'));
}
