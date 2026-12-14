import { api, esc, inr } from '../api.js';

export async function render(box) {
  const events = await api('GET', '/api/organiser/events');
  async function load(eventId) {
    const rows = await api('GET', '/api/organiser/bookings' + (eventId ? '?eventId=' + Number(eventId) : ''));
    const body = rows.map((b) =>
      '<tr><td><strong>' + esc(b.ref) + '</strong></td><td>' + esc(b.event) + '</td><td>' + esc(b.attendee) + '</td>' +
      '<td>' + esc(b.qty) + '</td><td>' + esc(inr(b.amount)) + '</td>' +
      '<td>' + esc(b.status) + (b.refundStatus ? ' <span class="og-sub">(refund ' + esc(b.refundStatus.toLowerCase()) + ')</span>' : '') + '</td>' +
      '<td>' + esc(new Date(b.bookedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })) + '</td><td>' + (b.checkedInAt ? 'Checked in' : b.status === 'Cancelled' ? '-' : 'Not yet') + '</td></tr>').join('');
    box.querySelector('.og-list').innerHTML = body
      ? '<table><thead><tr><th>REF</th><th>EVENT</th><th>ATTENDEE</th><th>TICKETS</th><th>AMOUNT</th><th>STATUS</th><th>BOOKED</th><th>ENTRY</th></tr></thead><tbody>' + body + '</tbody></table>'
      : '<p class="og-muted">No bookings for your events yet.</p>';
  }
  box.innerHTML = '<div class="og-panel og-form"><label>Event</label><select class="og-filter"><option value="">All my events</option>' +
    events.map((e) => '<option value="' + e.id + '">' + esc(e.title) + '</option>').join('') +
    '</select><div class="og-list" style="margin-top:16px"></div></div>';
  box.querySelector('.og-filter').onchange = (e) => load(e.target.value).catch(() => {});
  await load('');
}
