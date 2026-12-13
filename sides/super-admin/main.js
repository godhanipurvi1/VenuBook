const PAGES = {
  dashboard: 'Dashboard',
  users: 'Users',
  roles: 'Roles',
  'audit-log': 'Audit log',
  settings: 'Settings',
  reports: 'Reports'
};

const LOADERS = {
  dashboard: () => import('./pages/dashboard.js'),
  users: () => import('./pages/users.js')
};

export async function mount(container) {
  const back = document.createElement('a');
  back.textContent = '< All sides';
  back.href = '#';
  const title = document.createElement('h1');
  title.textContent = 'Super Admin';
  const nav = document.createElement('nav');
  nav.style.cssText = 'display:flex;gap:12px;margin:12px 0;flex-wrap:wrap';
  const body = document.createElement('section');
  container.append(back, title, nav, body);

  async function show(key) {
    [...nav.children].forEach(b => { b.style.fontWeight = b.dataset.page === key ? 'bold' : 'normal'; });
    body.textContent = 'Loading...';
    if (!LOADERS[key]) { body.textContent = PAGES[key] + ' is not built yet.'; return; }
    try {
      const mod = await LOADERS[key]();
      body.textContent = '';
      await mod.render(body);
    } catch (e) {
      body.textContent = 'Error: ' + e.message;
    }
  }

  Object.entries(PAGES).forEach(([key, label]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.dataset.page = key;
    b.onclick = () => show(key);
    nav.appendChild(b);
  });

  show('dashboard');
}
