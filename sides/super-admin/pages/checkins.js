import { api, h, table, when } from '../common.js';

export async function render(el) {
  const rows = await api('GET', '/api/admin/checkins');
  el.append(table(['Time', 'Attendee', 'Ref', 'Event'], rows.map(r => [
    when(r.checked_in_at), r.attendee_name || '-', r.ref, r.title || '-'
  ]), 'No check-ins yet. Staff record entries from the Check-in page on the public site.'));
}
