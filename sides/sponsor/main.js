const NAV = [
  ['dashboard', 'Dashboard'],
  ['opportunities', 'Opportunities'],
  ['applications', 'Applications'],
  ['sponsorships', 'Sponsorships'],
  ['payments', 'Payments and invoices'],
  ['assets', 'Brand assets'],
  ['campaigns', 'Campaigns'],
  ['analytics', 'Analytics'],
  ['messages', 'Messages'],
  ['reports', 'Reports'],
  ['support', 'Support'],
  ['profile', 'Company profile'],
];

// Screens are added here as their page files are written.
const LOADERS = {
  dashboard: () => import('./pages/dashboard.js'),
};

export function mount(container) {
  container.innerHTML = '';
container.classList.add('app-host');

  const root = document.createElement('div');
  root.className = 'app-shell';

  const aside = document.createElement('aside');
  const brand = document.createElement('div');
  brand.className = 'brand';
  brand.textContent = 'Foyer';
  const sub = document.createElement('small');
  sub.textContent = 'Sponsor';
  brand.appendChild(sub);

  const nav = document.createElement('nav');
  const logout = document.createElement('button');
  logout.type = 'button';
logout.className = 'btn ghost sm';
  logout.textContent = 'Log out';
  logout.onclick = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    location.reload();
  };
  aside.append(brand, nav, logout);

  const main = document.createElement('main');
  root.append(aside, main);
  container.appendChild(root);

  async function show(key) {
    [...nav.children].forEach(a => a.classList.toggle('on', a.dataset.page === key));
    main.textContent = '';
    const title = document.createElement('h1');
    title.textContent = NAV.find(n => n[0] === key)[1];
    const section = document.createElement('section');
    main.append(title, section);

    const load = LOADERS[key];
    if (!load) {
      section.textContent = 'This screen is not built yet.';
      return;
    }
    section.textContent = 'Loading...';
    try {
      const mod = await load();
      section.textContent = '';
      await mod.render(section);
      if (key !== 'dashboard') {
        const panel = document.createElement('div');
        panel.className = 'panel';
        panel.append(...section.childNodes);
        section.appendChild(panel);
      }
    } catch (e) {
      section.textContent = '';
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
    a.onclick = e => { e.preventDefault(); show(key); };
    nav.appendChild(a);
  });

  show('dashboard');
}

