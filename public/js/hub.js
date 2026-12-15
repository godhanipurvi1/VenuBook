const SIDES = [
  { slug: 'customer', name: 'Customer', desc: 'Discover and book events', pages: [] },
  { slug: 'super-admin', name: 'Super Admin', desc: 'Full platform control', pages: ['dashboard','users','roles','audit-log','settings','reports'] },
  { slug: 'website-ops', name: 'Website Ops', desc: 'Website operations', pages: ['dashboard','pages','faqs','banners','organisers'] },
  { slug: 'event-manager', name: 'Event Manager', desc: 'Event operations', pages: ['dashboard','events','event-detail','schedule','tasks','team'] },
  { slug: 'organiser', name: 'Organizer', desc: 'Own events and business', pages: ['dashboard','events','event-form','bookings','payouts'] },
  { slug: 'organiser-staff', name: 'Organizer Staff', desc: 'Assigned event tasks', pages: ['dashboard','tasks','task-detail'] },
  { slug: 'checkin-staff', name: 'Check-in Staff', desc: 'QR scanning and entry', pages: ['dashboard','scan','event-stats'] },
  { slug: 'speaker', name: 'Speaker', desc: 'Sessions and profile', pages: ['dashboard','invitations','sessions','session-detail','materials','messages','profile'] },
  { slug: 'sponsor', name: 'Sponsor', desc: 'Sponsorship and promotions', pages: ['dashboard','opportunities','applications','sponsorships','payments'] }
];

// Load the shared stylesheet once, so the hub uses the same colours as every side.
function loadGlobalStyles() {
  if (document.querySelector('link[data-foyer-global]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/styles/global.css';
  link.dataset.foyerGlobal = '';
  document.head.appendChild(link);
}
loadGlobalStyles();

const app = document.createElement('div');
app.className = 'hub-main';
document.body.appendChild(app);

function el(tag, text, className) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (className) e.className = className;
  return e;
}

// Clears the container and sets its width: 'full' for sides that draw their own layout.
function setLayout(full) {
  app.className = full ? 'hub-main full' : 'hub-main';
  app.innerHTML = '';
}

function renderList() {
  setLayout(false);
  app.appendChild(el('h1', 'Foyer: choose a side'));
  const grid = el('div', undefined, 'hub-grid');
  SIDES.forEach((s, i) => {
    const a = el('a', undefined, 'hub-card');
    a.href = '#' + s.slug;
    a.append(el('strong', (i + 1) + '. ' + s.name), el('div', s.desc, 'hub-desc'));
    grid.appendChild(a);
  });
  app.appendChild(grid);
}

async function renderSponsor() {
  setLayout(true);
  const bar = el('div', undefined, 'hub-topbar');
  const back = el('a', '< All sides');
  back.href = '#';
  bar.appendChild(back);
  const view = el('div', 'Loading...');
  app.append(bar, view);
  try {
    const { startSponsor } = await import('/sides/sponsor/boot.js');
    startSponsor(view);
  } catch (e) {
    view.textContent = 'Failed to load: ' + e.message;
  }
}

function renderSuperAdmin() {
  setLayout(true);
  import('/sides/super-admin/main.js')
    .then(m => m.mount(app))
    .catch(e => { app.textContent = 'Failed to load: ' + e.message; });
}

function renderOrganiser() {
  setLayout(true);
  import('/sides/organiser/main.js')
    .then(m => m.mount(app))
    .catch(e => { app.textContent = 'Failed to load: ' + e.message; });
}

function renderEventManager() {
  setLayout(true);
  import('/sides/event-manager/main.js')
    .then(m => m.mount(app))
    .catch(e => { app.textContent = 'Failed to load: ' + e.message; });
}

function renderCheckin() {
  setLayout(true);
  import('/sides/checkin-staff/main.js')
    .then(m => m.mount(app))
    .catch(e => { app.textContent = 'Failed to load: ' + e.message; });
}

function renderOrganiserStaff() {
  setLayout(true);
  import('/sides/organiser-staff/main.js')
    .then(m => m.mount(app))
    .catch(e => { app.textContent = 'Failed to load: ' + e.message; });
}

function renderSide(slug) {
  const side = SIDES.find(s => s.slug === slug);
  if (!side) return renderList();
  if (slug === 'customer') { location.replace('/'); return; }
  if (slug === 'super-admin') return renderSuperAdmin();
  if (slug === 'organiser') return renderOrganiser();
  if (slug === 'event-manager') return renderEventManager();
  if (slug === 'checkin-staff') return renderCheckin();
  if (slug === 'organiser-staff') return renderOrganiserStaff();
  if (slug === 'sponsor') return renderSponsor();
  if (slug === 'website-ops') {
    setLayout(true);
    const s = document.createElement('script');
    s.src = '/sides/website-ops/main.js';
    document.body.appendChild(s);
    return;
  }

  setLayout(false);
  const back = el('a', '< All sides', 'hub-back');
  back.href = '#';
  app.append(back, el('h1', side.name), el('p', side.desc, 'hub-muted'));
  const list = el('ul');
  side.pages.forEach(p => list.appendChild(el('li', p)));
  app.appendChild(list);
  app.appendChild(el('p', 'Screens will appear here as this side is built.', 'hub-muted'));
}

function route() {
  const slug = location.hash.replace('#', '');
  slug ? renderSide(slug) : renderList();
}

window.addEventListener('hashchange', route);
route();
