import { applyTheme } from './theme.js';

const NAV = [
  ['dashboard', 'Dashboard'],
  ['applications', 'Organiser applications'],
  ['bookings', 'Bookings and refunds'],
  ['events', 'Events'],
  ['approvals', 'Event approvals'],
  ['payouts', 'Payout requests'],
  ['coupons', 'Coupons'],
  ['checkins', 'Check-in log'],
  ['audit', 'Audit log'],
  ['settings', 'Settings'],
  ['users', 'Users'],
  ['roles', 'Roles'],
  ['reports', 'Reports']
];

const LOADERS = {
  dashboard: () => import('./pages/dashboard.js'),
  applications: () => import('./pages/applications.js'),
  bookings: () => import('./pages/bookings.js'),
  events: () => import('./pages/events.js'),
  approvals: () => import('./pages/approvals.js'),
  payouts: () => import('./pages/payouts.js'),
  coupons: () => import('./pages/coupons.js'),
  checkins: () => import('./pages/checkins.js'),
  audit: () => import('./pages/audit-log.js'),
  settings: () => import('./pages/settings.js'),
  users: () => import('./pages/users.js'),
  roles: () => import('./pages/roles.js'),
  reports: () => import('./pages/reports.js')
};

export async function mount(container) {
  applyTheme();
  container.innerHTML = '';
  container.classList.add('app-host');

  const root = document.createElement('div');
  root.className = 'sa-root';
  root.innerHTML = '<div class="app-shell"><aside><div class="brand">Foyer<small>Super admin</small></div><nav></nav><div class="foot"><a href="#">&lt; All sides</a><button class="btn ghost sm" type="button" data-act="logout">Log out</button></div></aside><main></main></div>';
  container.appendChild(root);

  const nav = root.querySelector('nav');
  const main = root.querySelector('main');

  root.querySelector('[data-act="logout"]').onclick = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    location.reload();
  };

  async function show(key) {
    [...nav.children].forEach(a => a.classList.toggle('on', a.dataset.page === key));
    main.innerHTML = '';
    const title = document.createElement('h1');
    title.textContent = NAV.find(n => n[0] === key)[1];
    const section = document.createElement('section');
    main.append(title, section);
    section.textContent = 'Loading...';
    try {
      const mod = await LOADERS[key]();
      section.textContent = '';
      await mod.render(section);
      if (key !== 'dashboard') {
        const panel = document.createElement('div');
        panel.className = 'panel';
        panel.append(...section.childNodes);
        section.appendChild(panel);
      }
      section.querySelectorAll('button:not([class])').forEach(b => { b.className = 'btn sm'; });
    } catch (e) {
      section.innerHTML = '';
      const err = document.createElement('p');
      err.className = 'err';
      err.textContent = 'Error: ' + e.message;
      section.appendChild(err);
    }
  }

  NAV.forEach(([key, label]) => {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = '#';
    a.dataset.page = key;
    a.onclick = (e) => { e.preventDefault(); show(key); };
    nav.appendChild(a);
  });

  show('dashboard');
}

