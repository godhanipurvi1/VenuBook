import { api } from '../api.js';

function tile(value, label) {
  const card = document.createElement('div');
  card.className = 'card';
  const n = document.createElement('div');
  n.className = 'n';
  n.textContent = value;
  const l = document.createElement('div');
  l.className = 'l';
  l.textContent = label;
  card.append(n, l);
  return card;
}

export async function render(section) {
  const d = await api('/dashboard');
  const shown = v => (v === null ? 'Not connected yet' : String(v));

  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.append(
    tile(shown(d.applications), 'Total applications'),
    tile(shown(d.sponsorships), 'Active sponsorships'),
    tile(shown(d.invoices), 'Outstanding invoices'),
    tile(d.campaignsTotal, 'Campaigns'),
    tile(d.campaignsPending, 'Campaigns awaiting approval'),
    tile(d.supportOpen, 'Open support requests'),
    tile(d.messagesUnread, 'Unread messages'),
  );

  const note = document.createElement('p');
  note.className = 'note';
  note.textContent = 'Impressions, clicks, QR scans and leads need campaign tracking, which is not connected yet.';

  section.append(grid, note);
}
