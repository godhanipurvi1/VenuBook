import { h, money } from '../common.js';
import { api } from '../common.js';

export async function render(el) {
  const d = await api('GET', '/api/admin/dashboard');
  const cards = [
    [money(d.gross), 'Gross booking value'],
    [d.confirmed ?? 0, 'Confirmed bookings'],
    [d.ticketsSold ?? 0, 'Tickets sold'],
    [money(d.commission), 'Platform commission (' + (d.commissionPct ?? 10) + '%)'],
    [money(d.refundsDone), 'Refunds completed'],
    [d.pendingRefunds ?? 0, 'Pending refunds'],
    [d.pendingApplications ?? 0, 'Pending organiser applications'],
    [d.checkins ?? 0, 'Check-ins recorded']
  ];
  el.append(h('div', { class: 'stats' },
    cards.map(([v, l]) => h('div', { class: 'stat' }, h('b', {}, String(v)), h('span', {}, l)))));

  const byEvent = d.byEvent || [];
  const recent = d.recent || [];
  el.append(h('div', { class: 'two' },
    h('div', { class: 'panel' },
      h('h2', {}, 'Tickets sold by event'),
      byEvent.length
        ? byEvent.map(r => h('div', { class: 'bar' }, h('span', {}, r.title), h('span'), h('b', {}, String(r.sold))))
        : h('p', { class: 'muted' }, 'No events yet.'),
      h('p', { class: 'note' }, 'Organiser payable is ' + money(d.payable) + ' (gross less commission). Figures cover confirmed bookings only.')),
    h('div', { class: 'panel' },
      h('h2', {}, 'Recent bookings'),
      recent.length
        ? recent.map(b => h('div', { class: 'bar' }, h('span', {}, b.title), h('span', {}, b.ref), h('span', {}, money(b.total))))
        : h('p', { class: 'muted' }, 'No bookings yet.'))));
}
