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

const app = document.createElement('main');
app.style.cssText = 'font-family:system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 16px';
document.body.appendChild(app);

function el(tag, text, style) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

function renderList() {
  app.innerHTML = '';
  app.appendChild(el('h1', 'Foyer: choose a side'));
  const grid = el('div', undefined, 'display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px');
  SIDES.forEach((s, i) => {
    const a = el('a', undefined, 'display:block;padding:18px;border:1px solid #ccc;border-radius:12px;text-decoration:none;color:inherit');
    a.href = '#' + s.slug;
    a.append(el('strong', (i + 1) + '. ' + s.name), el('div', s.desc));
    grid.appendChild(a);
  });
  app.appendChild(grid);
}

function renderSide(slug) {
  const side = SIDES.find(s => s.slug === slug);
  if (!side) return renderList();
  if (slug === 'customer') { location.replace('/'); return; }
  if (slug === 'super-admin') { app.innerHTML = ''; import('/sides/super-admin/main.js').then(m => m.mount(app)).catch(e => { app.textContent = 'Failed to load: ' + e.message; }); return; }
  app.innerHTML = '';
  const back = el('a', '< All sides');
  back.href = '#';
  app.append(back, el('h1', side.name), el('p', side.desc));
  const list = el('ul');
  side.pages.forEach(p => list.appendChild(el('li', p)));
  app.appendChild(list);
  app.appendChild(el('p', 'Screens will appear here as this side is built.', 'color:#777'));
}

function route() {
  const slug = location.hash.replace('#', '');
  slug ? renderSide(slug) : renderList();
}

window.addEventListener('hashchange', route);
route();

