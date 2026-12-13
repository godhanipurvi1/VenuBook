import { state } from './state.js';
import { $ } from './ui/dom.js';
import { needLogin, renderHeader } from './ui/components.js';
import { home } from './pages/home.js';
import { explore } from './pages/explore.js';
import { event as eventPage } from './pages/event.js';
import { checkout, confirmPage } from './pages/checkout.js';
import * as account from './pages/account.js';
import * as auth from './pages/auth.js';
import * as info from './pages/info.js';
import * as profilePage from './pages/profile.js';

// Route table. auth: needs a logged-in user. roles: only these roles may view.
const ROUTES = {
  '': { page: home },
  explore: { page: explore },
  event: { page: eventPage },
  checkout: { page: checkout, auth: true },
  confirm: { page: confirmPage, auth: true },
  tickets: { page: account.tickets, auth: true },
  profile: { page: profilePage.profile, auth: true },
  dashboard: { page: account.dashboard, auth: true },
  payments: { page: account.payments, auth: true },
  favourites: { page: account.favourites, auth: true },
  notifications: { page: account.notifications, auth: true },
  checkin: { page: info.checkin, auth: true, roles: ['staff', 'admin'] },
  organiser: { page: info.organiser, auth: true },
  login: { page: auth.login },
  register: { page: auth.register },
  otp: { page: auth.otp },
  forgot: { page: auth.forgot },
  reset: { page: auth.reset },
  about: { page: info.about },
  faq: { page: info.faq },
  contact: { page: info.contact },
  legal: { page: info.legal },
  upcoming: { page: info.upcoming },
  featured: { page: info.featured },
  categories: { page: info.categories },
};

// "#/event/3?ref=x" becomes { name: 'event', arg: '3', query }
function parse() {
  const [path, qs = ''] = (location.hash.slice(1) || '/').split('?');
  const [name = '', arg = ''] = path.split('/').filter(Boolean);
  return { name, arg, query: new URLSearchParams(qs) };
}

let current = 0; // Increments on every navigation so stale renders are dropped.

async function paint(page, ctx, token) {
  const main = $('#main');
  try {
    const html = await page.render(ctx);
    if (token !== current) return;
    main.innerHTML = html;
    page.mount?.(main, ctx);
  } catch (err) {
    if (token !== current) return;
    if (err.status === 404) return paint(info.notFound, ctx, token);
    main.innerHTML = info.errorView(err.message);
  }
}

export async function render() {
  const { name, arg, query } = parse();
  const token = ++current;

  document.querySelectorAll('.nav a[data-page]')
    .forEach(a => a.classList.toggle('on', a.dataset.page === (name || 'home')));
  renderHeader();

  const route = Object.hasOwn(ROUTES, name) ? ROUTES[name] : null;
  if (!route) return paint(info.notFound, {}, token);

  if (route.auth && !state.user) return needLogin();
  if (route.roles && !route.roles.includes(state.user.role)) return paint(info.staffOnly, {}, token);

  $('#main').innerHTML = '<p class="loading">Loading…</p>';
  await paint(route.page, { arg, query, name }, token);
  if (token === current) window.scrollTo(0, 0);
}