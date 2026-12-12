// Global event delegation. Pages render plain HTML with data-form and
// data-act attributes. This file wires them to the API.
import { api } from './api.js';
import { state } from './state.js';
import { $, esc, fmt, fdate, fstamp, inr } from './ui/dom.js';
import { toast, renderHeader, refresh, needLogin } from './ui/components.js';
import { applyTheme, isDark } from './ui/theme.js';

const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const fail = message => { throw new Error(message); };
const firstName = name => name.split(' ')[0];

// Runs a form handler. Errors appear under the form, or as a toast if the form has no error line.
const attempt = fn => async form => {
  const err = form.querySelector('.err');
  if (err) err.textContent = '';
  try {
    await fn(form);
  } catch (e) {
    if (err) err.textContent = e.message;
    else toast(e.message);
  }
};

const FORMS = {
  search: form => {
    location.hash = '#/explore?q=' + encodeURIComponent(form.elements.q.value.trim());
  },

  login: attempt(async form => {
    const { email, password } = form.elements;
    if (!isEmail(email.value.trim())) fail('Enter a valid email address.');
    if (password.value.length < 8) fail('Password must be at least 8 characters.');
    const { user } = await api.post('/api/auth/login', { email: email.value.trim(), password: password.value });
    state.user = user;
    renderHeader();
    toast(`Welcome back, ${firstName(user.name)}.`);
    const next = state.returnTo || '#/tickets';
    state.returnTo = null;
    location.hash = next;
  }),

  register: attempt(async form => {
    const { name, email, password } = form.elements;
    if (!name.value.trim()) fail('Add your full name.');
    if (!isEmail(email.value.trim())) fail('Enter a valid email address.');
    if (password.value.length < 8) fail('Password must be at least 8 characters.');
    const { user } = await api.post('/api/auth/register', {
      name: name.value, email: email.value, password: password.value,
    });
    state.user = user;
    renderHeader();
    toast('Account created. Welcome to Foyer.');
    const next = state.returnTo || '#/explore';
    state.returnTo = null;
    location.hash = next;
  }),

  forgot: attempt(async form => {
    const email = form.elements.email.value.trim();
    if (!isEmail(email)) fail('Enter a valid email address.');
    await api.post('/api/auth/forgot', { email });
    toast(`Reset link sent to ${email} (demo).`);
    location.hash = '#/login';
  }),

  profile: attempt(async form => {
    const { name, phone } = form.elements;
    const { user } = await api.patch('/api/me/profile', { name: name.value, phone: phone.value });
    state.user = user;
    renderHeader();
    toast('Profile saved.');
  }),

  checkout: attempt(async form => {
    const { name, email, card, exp, cvv, coupon } = form.elements;
    const paid = form.dataset.paid === '1';

    if (!name.value.trim() || !isEmail(email.value.trim())) fail('Add your name and a valid email.');
    if (paid) {
      if (card.value.replace(/\s/g, '').length !== 16) fail('Enter a 16-digit card number.');
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp.value)) fail('Use an expiry date in MM/YY format.');
      if (!/^\d{3}$/.test(cvv.value)) fail('CVV must be 3 digits.');
    }

    const body = {
      eventId: Number(form.dataset.id),
      qty: Number(form.dataset.qty),
      coupon: coupon.value,
      name: name.value,
      email: email.value,
    };
    if (paid) Object.assign(body, { card: card.value, exp: exp.value, cvv: cvv.value });

    const { booking } = await api.post('/api/bookings', body);
    toast(paid ? 'Payment received. Your tickets are ready.' : 'Seats confirmed.');
    location.hash = '#/confirm/' + booking.ref;
  }),

  review: attempt(async form => {
    if (!state.user) return needLogin();
    const { stars, text } = form.elements;
    await api.post(`/api/events/${form.dataset.id}/reviews`, { stars: Number(stars.value), text: text.value });
    toast('Thanks for your review.');
    refresh();
  }),

  contact: attempt(async form => {
    const { name, email, topic, message } = form.elements;
    await api.post('/api/contact', {
      name: name.value, email: email.value, topic: topic.value, message: message.value,
    });
    toast('Thanks. We reply within one working day.');
    form.reset();
  }),

  organiser: attempt(async form => {
    if (!state.user) return needLogin();
    const f = form.elements;
    await api.post('/api/organiser', {
      org: f.org.value, name: f.name.value, email: f.email.value,
      type: f.type.value, site: f.site.value, about: f.about.value,
    });
    toast('Application submitted.');
    refresh();
  }),

  newsletter: attempt(async form => {
    await api.post('/api/newsletter', { email: form.elements.email.value });
    toast('Subscribed. Thanks for joining.');
    form.reset();
  }),

  checkin: attempt(async form => {
    const result = await api.post('/api/bookings/checkin', { ref: form.elements.ref.value });
    $('#result').innerHTML = `<div class="panel">
      <span class="status${result.admitted ? '' : ' off'}">${result.admitted ? 'Admitted' : 'Denied'}</span>
      <p class="gap-sm">${esc(result.message)}</p>
    </div>`;
    form.reset();
  }),
};

function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Toggles a favourite or reminder. Both use the same pattern.
async function toggleFlag(el, kind) {
  if (!state.user) return needLogin();
  const id = el.dataset.id;
  const on = el.getAttribute('aria-pressed') !== 'true';
  await (on ? api.post : api.del)(`/api/events/${id}/${kind}`);
  if (kind === 'favourite') toast(on ? 'Saved to favourites.' : 'Removed from favourites.');
  else toast(on ? 'Reminder set for 24 hours before.' : 'Reminder removed.');
  refresh();
}

const ACTIONS = {
  theme: () => applyTheme(isDark() ? 'light' : 'dark'),

  async logout() {
    await api.post('/api/auth/logout');
    state.user = null;
    renderHeader();
    toast('You have logged out.');
    location.hash = '#/';
  },

  forgot: () => { location.hash = '#/forgot'; },

  share: () => {
    navigator.clipboard?.writeText(location.href).catch(() => {});
    toast('Event link copied.');
  },

  fav: el => toggleFlag(el, 'favourite'),
  remind: el => toggleFlag(el, 'reminder'),

  async cancel(el) {
    await api.post(`/api/bookings/${el.dataset.ref}/cancel`);
    toast('Booking cancelled. Refund queued (demo).');
    refresh();
  },

  async readall() {
    await api.post('/api/me/notifications/read');
    refresh();
  },

  async invoice(el) {
    const { booking: b } = await api.get(`/api/bookings/${el.dataset.ref}`);
    const e = b.event;
    const lines = [
      'FOYER BOOKING SUMMARY (demo, not a tax invoice)', '',
      `Reference: ${b.ref}`,
      `Event: ${e.title}`,
      `Date: ${fdate(e.date)}, ${e.time}`,
      `Venue: ${e.venue}, ${e.city}`,
      `Tickets: ${b.qty}`,
      `Total paid: ${inr(b.total)}`,
      `Status: ${b.status}`,
      `Booked: ${fstamp(b.createdAt)}`,
    ];
    download(lines.join('\n'), `${b.ref}-invoice.txt`);
  },
};

document.addEventListener('submit', e => {
  const key = e.target.dataset?.form;
  if (!key || !FORMS[key]) return;
  e.preventDefault();
  FORMS[key](e.target);
});

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  const action = el && ACTIONS[el.dataset.act];
  if (!action) return;
  Promise.resolve(action(el)).catch(err => toast(err.message));
});