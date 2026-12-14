// sides/sponsor/main.js: sponsor shell with sidebar, log out, and one screen at a time.
import { h } from './ui.js';

const NAV = [
  ['dashboard', 'Dashboard', () => import('./pages/dashboard.js')],
  ['opportunities', 'Opportunities', () => import('./pages/opportunities.js')],
  ['applications', 'Applications', () => import('./pages/applications.js')],
  ['sponsorships', 'Sponsorships', () => import('./pages/sponsorships.js')],
  ['payments', 'Payments and invoices', () => import('./pages/payments.js')],
  ['assets', 'Brand assets', () => import('./pages/assets.js')],
  ['campaigns', 'Campaigns', () => import('./pages/campaigns.js')],
  ['analytics', 'Analytics', () => import('./pages/analytics.js')],
  ['messages', 'Messages', () => import('./pages/messages.js')],
  ['reports', 'Reports', () => import('./pages/reports.js')],
  ['support', 'Support', () => import('./pages/support.js')],
  ['profile', 'Company profile', () => import('./pages/profile.js')],
];

export function mount(container) {
  container.replaceChildren();
  container.classList.add('app-host');

  const nav = h('nav');
  const main = h('main');
  const links = {};

  const logout = h('button', {
    type: 'button',
    class: 'btn ghost sm',
    onclick: async () => {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
      location.reload();
    },
  }, 'Log out');

  container.appendChild(h('div', { class: 'app-shell' },
    h('aside', {},
      h('div', { class: 'brand' }, 'Foyer', h('small', {}, 'Sponsor')),
      nav,
      h('div', { class: 'foot' }, logout)),
    main));

  async function show(key) {
    Object.entries(links).forEach(([k, a]) => a.classList.toggle('on', k === key));
    const section = h('section', { class: 'screen' }, h('p', { class: 'muted' }, 'Loading...'));
    main.replaceChildren(section);
    try {
      const load = NAV.find(n => n[0] === key)[2];
      const mod = await load();
      await mod.render(section);
    } catch (e) {
      section.replaceChildren(h('p', { class: 'err' }, 'Error: ' + e.message));
    }
  }

  NAV.forEach(([key, label]) => {
    links[key] = h('a', { href: '#', onclick: e => { e.preventDefault(); show(key); } }, label);
    nav.appendChild(links[key]);
  });

  show('dashboard');
}
