import { api, h, table, money } from '../common.js';

export async function render(el) {
  const rows = await api('GET', '/api/admin/events');
  el.append(table(['Event', 'City', 'Venue', 'Date', 'Price', 'Capacity', 'Sold', 'Left'], rows.map(e => [
    h('div', {}, h('b', {}, (e.emoji ? e.emoji + ' ' : '') + e.title), h('div', { class: 'muted' }, e.category || '')),
    e.city || '-',
    e.venue || '-',
    [e.event_date, e.event_time].filter(Boolean).join(' ') || '-',
    e.price ? money(e.price) : 'Free',
    String(e.seats),
    String(e.sold),
    String(e.left)
  ]), 'No events yet.'));
  el.append(h('p', { class: 'note' }, 'Events come from the public catalogue. Creating, approving and pausing events is not connected yet.'));
}
