import { api, h, table, pill, money } from '../common.js';

export async function render(el) {
  const rows = await api('GET', '/api/admin/bookings');
  el.append(table(['Ref', 'Event', 'Attendee', 'Qty', 'Total', 'Status'], rows.map(b => [
    b.ref,
    b.title || '-',
    b.attendee_name || '-',
    String(b.qty),
    money(b.total),
    pill(b.status)
  ]), 'No bookings yet.'));
  el.append(h('p', { class: 'note' }, 'Refunds are not tracked in the database yet, so no refund actions are shown.'));
}
