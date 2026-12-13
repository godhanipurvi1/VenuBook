import { state } from '../state.js';
import { api } from '../api.js';
import { emptyState, pageHead } from '../ui/components.js';
import { esc, fdate, inr, plural } from '../ui/dom.js';

const BIO_MAX = 280;
let justSaved = false;

const initial = name => (name || '?').trim().charAt(0).toUpperCase();

function ticketRow(b) {
  const cancelled = b.status === 'Cancelled';
  return `
  <a class="panel row-item" href="#/confirm/${esc(b.ref)}">
    <div class="cover sm" style="--c:${b.event.hue}"><span>${b.event.emoji}</span></div>
    <div class="grow">
      <h3 style="margin-bottom:2px">${esc(b.event.title)}</h3>
      <p class="muted" style="margin:0">${fdate(b.event.date)} | ${plural(b.qty, 'ticket')}${cancelled ? ' | Cancelled' : ''}</p>
    </div>
  </a>`;
}

export const profile = {
  async render() {
    const u = state.user;
    if (!u) {
      return pageHead('Your profile', 'Log in to see your profile.') +
        `<div class="panel"><a class="btn" href="#/login">Log in</a></div>`;
    }

    let stats = { activeBookings: 0, totalSpent: 0, savedEvents: 0, remindersSet: 0 };
    let upcoming = [];
    let list = [];
    try {
      const [d, l] = await Promise.all([api.get('/api/me/dashboard'), api.get('/api/bookings')]);
      stats = d.stats;
      upcoming = d.upcoming;
      list = l;
    } catch (ex) { /* the page still shows the details form */ }

    const meta = [u.email, u.phone, u.city].filter(Boolean).map(esc).join(' | ');
    const savedMsg = justSaved ? 'Profile saved.' : '';
    justSaved = false;

    return `
${pageHead('Your profile', 'Your details, bookings and preferences in one place.')}
<div class="panel profile-head">
  <div class="avatar big" aria-hidden="true">${esc(initial(u.name))}</div>
  <div>
    <h2>${esc(u.name || 'Add your name')}</h2>
    <p class="muted" style="margin:0">${meta}</p>
    ${u.bio ? `<p style="margin:8px 0 0">${esc(u.bio)}</p>` : ''}
  </div>
</div>

<div class="stats" style="margin-top:20px">
  <div class="panel stat"><b>${stats.activeBookings}</b><span>Active bookings</span></div>
  <div class="panel stat"><b>${inr(stats.totalSpent)}</b><span>Total spent</span></div>
  <div class="panel stat"><b>${stats.savedEvents}</b><span>Saved events</span></div>
  <div class="panel stat"><b>${stats.remindersSet}</b><span>Reminders set</span></div>
</div>

<div class="panel" style="margin-top:20px">
  <div class="sec-head"><h2 style="margin:0">My booked tickets</h2><a href="#/tickets">Manage all tickets</a></div>
  ${list.length
    ? `<div class="list" style="margin-top:16px">${list.slice(0, 5).map(ticketRow).join('')}</div>`
    : emptyState('No bookings yet.', 'Tickets you book will show up here.', '<a class="btn" href="#/explore">Explore events</a>')}
</div>

<div class="two-col" style="margin-top:20px">
  <div class="panel">
    <h3>Personal details</h3>
    <form class="form" data-form="profile-edit" novalidate>
      <label>Full name
        <input name="name" value="${esc(u.name || '')}" maxlength="80" required>
      </label>
      <label>Email
        <input value="${esc(u.email || '')}" disabled>
      </label>
      <label>Phone
        <input name="phone" value="${esc(u.phone || '')}" placeholder="+91 98xxx xxxxx" inputmode="tel">
      </label>
      <label>City
        <input name="city" value="${esc(u.city || '')}" placeholder="Ahmedabad" maxlength="60">
      </label>
      <label>About you
        <textarea name="bio" rows="3" maxlength="${BIO_MAX}" style="resize:vertical" placeholder="A line about what you enjoy">${esc(u.bio || '')}</textarea>
      </label>
      <p class="err" role="alert"></p>
      <p class="ok" role="status" style="color:var(--teal);font-weight:700;margin:0;min-height:1.2em">${savedMsg}</p>
      <button class="btn" type="submit">Save changes</button>
    </form>
  </div>

  <div>
    <div class="panel">
      <div class="sec-head"><h3 style="margin:0">Next tickets</h3><a href="#/tickets">All tickets</a></div>
      ${upcoming.length
        ? `<div class="stack" style="margin-top:12px">${upcoming.map(b => `<a href="#/confirm/${esc(b.ref)}">${esc(b.event.title)} | ${fdate(b.event.date)}</a>`).join('')}</div>`
        : '<p class="muted" style="margin:12px 0 0">No upcoming tickets. <a href="#/explore" style="color:var(--teal);font-weight:700">Find an event</a></p>'}
    </div>
    <div class="panel" style="margin-top:20px">
      <h3>Quick links</h3>
      <div class="stack">
        <a href="#/favourites">Saved events</a>
        <a href="#/payments">Payment history</a>
        <a href="#/notifications">Notifications</a>
      </div>
    </div>
  </div>
</div>`;
  },

  mount(main) {
    const form = main.querySelector('[data-form="profile-edit"]');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = form.querySelector('.err');
      const ok = form.querySelector('.ok');
      const btn = form.querySelector('button[type="submit"]');

      const body = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        city: form.elements.city.value.trim(),
        bio: form.elements.bio.value.trim().slice(0, BIO_MAX),
      };

      err.textContent = '';
      ok.textContent = '';

      if (!body.name) {
        err.textContent = 'Please enter your name.';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Saving...';

      try {
        const { user } = await api.patch('/api/me/profile', body);
        Object.assign(state.user, user || body);
        justSaved = true;
        window.dispatchEvent(new Event('hashchange'));
      } catch (ex) {
        err.textContent = ex.message || 'Could not save your profile. Please try again.';
        btn.disabled = false;
        btn.textContent = 'Save changes';
      }
    });
  },
};