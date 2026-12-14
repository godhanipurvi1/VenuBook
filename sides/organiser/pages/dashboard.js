import { api, esc, inr, fdate } from '../api.js';

export async function render(box) {
  const d = await api('GET', '/api/organiser/dashboard');
  const cards = [
    ['Events', d.events], ['Published', d.published], ['Awaiting approval', d.awaitingApproval],
    ['Confirmed bookings', d.confirmedBookings], ['Tickets sold', d.ticketsSold],
    ['Gross booking value', inr(d.grossBookingValue)], ['Platform commission (10%)', inr(d.platformCommission)],
    ['Available balance', inr(d.availableBalance)]
  ];
  const rows = (d.upcoming || []).map((e) =>
    '<tr><td><strong>' + esc(e.title) + '</strong><div class="og-sub">' + esc(fdate(e.date)) + ' \u00b7 ' + esc(e.city) +
    '</div></td><td>' + esc(e.status) + '</td><td>' + esc(e.sold) + ' sold</td></tr>').join('');
  box.innerHTML = '<div class="og-cards">' +
    cards.map(([label, value]) => '<div class="og-card"><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>').join('') +
    '</div><div class="og-panel"><h2>Upcoming events</h2>' +
    (rows ? '<table><tbody>' + rows + '</tbody></table>' : '<p class="og-muted">No upcoming events.</p>') +
    '</div><p class="og-sub">Commission and balance are estimates from confirmed bookings. Gateway fees and taxes are not separated yet.</p>';
}
