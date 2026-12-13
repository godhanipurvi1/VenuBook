import { $, esc, fmt, fdate, plural } from './dom.js';
import { state } from '../state.js';

export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2800);
}

// Re-runs the router for the current hash, e.g. after a save.
export const refresh = () => window.dispatchEvent(new Event('hashchange'));

export function needLogin() {
  state.returnTo = location.hash || '#/';
  toast('Log in to continue.');
  location.hash = '#/login';
}

export function renderHeader() {
  const u = state.user;
  $('#auth').innerHTML = u
    ? `<a href="#/notifications">Alerts</a>
       <a href="#/dashboard">Dashboard</a>
       <a href="#/profile">Profile</a>
       <a class="avatar" href="#/profile" aria-label="Your profile">${esc(u.name[0].toUpperCase())}</a>`
    : `<a href="#/login">Log in</a>
       <a class="btn sm" href="#/register">Sign up</a>`;
}

export const cover = (e, size = '') =>
  `<div class="cover ${size}" style="--c:${e.hue}"><span>${e.emoji}</span></div>`;

export function seatLabel(e) {
  if (e.seatsLeft <= 0) return { text: 'Sold out', hot: true };
  if (e.seatsLeft < 20) return { text: `Only ${e.seatsLeft} left`, hot: true };
  return { text: `${e.seatsLeft} seats`, hot: false };
}

export function pill(e) {
  const s = seatLabel(e);
  return `<span class="pill${s.hot ? ' hot' : ''}">${s.text}</span>`;
}

export const card = e => `<a class="card" href="#/event/${e.id}">
  ${cover(e)}
  <div class="card-body">
    <p class="meta">${esc(e.category)}</p>
    <h3>${esc(e.title)}</h3>
    <p class="muted">${esc(e.venue)}, ${esc(e.city)}</p>
    <p class="muted">${fdate(e.date)}</p>
    <div class="row between"><b>${fmt(e.price)}</b>${pill(e)}</div>
  </div>
</a>`;

// Placeholder QR pattern, as in the reference design. Swap in a real QR
// encoder (for example the qrcode package) to encode the booking reference.
export function qr(seed) {
  let cells = '';
  for (let i = 0; i < 121; i++) {
    const on = (seed.charCodeAt(i % seed.length) * (i + 7)) % 3 === 0 || [0, 10, 110, 120, 6, 60, 64].includes(i);
    cells += `<i class="${on ? 'on' : ''}"></i>`;
  }
  return `<div class="qr" role="img" aria-label="Ticket QR code">${cells}</div>`;
}

export const pageHead = (title, sub = '') =>
  `<section class="page-head"><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</section>`;

export const emptyState = (title, body, action = '') =>
  `<div class="empty"><h3>${title}</h3><p>${body}</p>${action}</div>`;