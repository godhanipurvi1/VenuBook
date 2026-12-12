import { api } from '../api.js';
import { state } from '../state.js';
import { card, emptyState, pageHead } from '../ui/components.js';
import { esc, fdate, fstamp, inr, plural } from '../ui/dom.js';

export const tickets = {
  async render() {
    const list = await api.get('/api/bookings');
    const body = list.length
      ? `<div class="list">${list.map(b => `
          <article class="panel row-item">
            <div class="cover sm" style="--c:${b.event.hue}"><span>${b.event.emoji}</span></div>
            <div class="grow">
              <h3 style="margin-bottom:2px">${esc(b.event.title)}</h3>
              <p class="muted">${fdate(b.event.date)} | ${plural(b.qty, 'ticket')} | Ref ${esc(b.ref)}</p>
              <span class="status${b.status === 'Cancelled' ? ' off' : ''}">${b.status}</span>${b.checkedInAt ? ' <span class="status">Checked in</span>' : ''}
            </div>
            <div class="actions">
              <a class="btn ghost sm" href="#/confirm/${esc(b.ref)}">Show ticket</a>
              <button class="btn ghost sm" data-act="invoice" data-ref="${esc(b.ref)}">Invoice</button>
              ${b.status === 'Confirmed' ? `<button class="btn ghost sm" data-act="cancel" data-ref="${esc(b.ref)}">Cancel</button>` : ''}
            </div>
          </article>`).join('')}</div>`
      : emptyState('No tickets yet.', 'Find something you like and book your first seat.',
          '<a class="btn" href="#/explore">Explore events</a>');
    return pageHead('My tickets', 'Show the QR code at the entrance.') + body;
  },
};

export const profile = {
  render() {
    const u = state.user;
    return pageHead('Your profile', 'Keep your details up to date for faster checkout.') + `
<div class="panel narrow">
  <form class="form" data-form="profile" novalidate>
    <label>Full name<input name="name" value="${esc(u.name)}" required></label>
    <label>Email<input value="${esc(u.email)}" disabled></label>
    <label>Phone<input name="phone" value="${esc(u.phone || '')}" placeholder="+91 98xxx xxxxx"></label>
    <p class="err" role="alert"></p>
    <button class="btn">Save changes</button>
  </form>
  <button class="btn ghost gap" data-act="logout">Log out</button>
</div>`;
  },
};

export const dashboard = {
  async render() {
    const { stats, upcoming } = await api.get('/api/me/dashboard');
    const first = esc(state.user.name.split(' ')[0]);
    const staffLink = state.user.role !== 'customer' ? '<a href="#/checkin">Check-in (staff)</a>' : '';

    return `
${pageHead(`Hi, ${first}`, 'Your bookings, favourites and reminders in one place.')}
<div class="stats">
  <div class="panel stat"><b>${stats.activeBookings}</b><span>Active bookings</span></div>
  <div class="panel stat"><b>${inr(stats.totalSpent)}</b><span>Total spent</span></div>
  <div class="panel stat"><b>${stats.savedEvents}</b><span>Saved events</span></div>
  <div class="panel stat"><b>${stats.remindersSet}</b><span>Reminders set</span></div>
</div>

<section class="section">
  <div class="sec-head"><h2>Next up</h2><a href="#/tickets">All tickets</a></div>
  ${upcoming.length
    ? `<div class="list">${upcoming.map(b => `
        <a class="panel row-item" href="#/confirm/${esc(b.ref)}">
          <div class="cover sm" style="--c:${b.event.hue}"><span>${b.event.emoji}</span></div>
          <div class="grow">
            <h3 style="margin-bottom:2px">${esc(b.event.title)}</h3>
            <p class="muted">${fdate(b.event.date)} | ${plural(b.qty, 'ticket')}</p>
          </div>
        </a>`).join('')}</div>`
    : emptyState('Nothing booked yet.', 'Pick an event to get started.', '<a class="btn" href="#/explore">Explore events</a>')}
</section>

<section class="section two-col">
  <div class="panel">
    <h3>Quick links</h3>
    <div class="stack">
      <a href="#/favourites">Saved events</a>
      <a href="#/payments">Payment history</a>
      ${staffLink}
      <a href="#/profile">Edit profile</a>
    </div>
  </div>
  <div class="panel">
    <h3>Notifications</h3>
    <ul class="notes">
      <li>Booking confirmations appear after checkout.</li>
      <li>Reminders you set are sent 24 hours before each event (simulated here).</li>
    </ul>
  </div>
</section>`;
  },
};

export const payments = {
  async render() {
    const list = await api.get('/api/me/payments');
    const head = pageHead('Payment history', 'Every payment and refund for your bookings.');
    if (!list.length) {
      return head + emptyState('No payments yet.', 'Your payment history will show up here after your first booking.');
    }
    const rows = list.map(b => `<tr>
        <td>${esc(b.ref)}</td>
        <td>${esc(b.event.title)}</td>
        <td>${fstamp(b.createdAt)}</td>
        <td>${inr(b.total)}</td>
        <td><span class="status${b.status === 'Cancelled' ? ' off' : ''}">${b.status === 'Cancelled' ? 'Refund queued' : 'Paid'}</span></td>
      </tr>`).join('');
    return head + `<div class="panel table-wrap"><table>
      <thead><tr><th>Reference</th><th>Event</th><th>Booked on</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  },
};

export const favourites = {
  async render() {
    const list = await api.get('/api/me/favourites');
    return pageHead('Saved events', 'Events you favourited.') + (list.length
      ? `<div class="grid">${list.map(card).join('')}</div>`
      : emptyState('No saved events yet.', 'Tap Save on any event to find it here.',
          '<a class="btn" href="#/explore">Explore events</a>'));
  },
};

export const notifications = {
  async render() {
    const { seenAt, items } = await api.get('/api/me/notifications');
    const rows = items.length
      ? items.map(i => `<a class="notice-row" href="${esc(i.href)}">
          ${i.at > seenAt ? '<span class="status">New</span> ' : ''}${esc(i.text)}
          <div class="muted small">${fstamp(i.at)}</div>
        </a>`).join('')
      : '<p class="muted">No notifications yet. Booking and check-in updates appear here.</p>';

    return pageHead('Notifications', 'Booking, check-in and refund updates.') + `
<div class="panel">
  ${rows}
  <button class="btn ghost sm gap" data-act="readall">Mark all as read</button>
</div>`;
  },
};