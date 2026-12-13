export async function render(el) {
  const res = await fetch('/api/admin/dashboard', { credentials: 'include' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || ('HTTP ' + res.status));
  }
  const d = await res.json();
  const cards = [
    ['Users', d.users],
    ['Events', d.events],
    ['Bookings', d.bookings],
    ['Revenue', '\u20B9' + (d.revenuePaise / 100).toLocaleString('en-IN')]
  ];
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px';
  cards.forEach(([label, value]) => {
    const c = document.createElement('div');
    c.style.cssText = 'border:1px solid #ccc;border-radius:10px;padding:16px';
    const v = document.createElement('div');
    v.style.cssText = 'font-size:1.6em;font-weight:bold';
    v.textContent = value;
    const l = document.createElement('div');
    l.textContent = label;
    c.append(v, l);
    grid.appendChild(c);
  });
  el.appendChild(grid);
}
