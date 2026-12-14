import { api } from '../api.js';
import { h, page, card, note } from '../ui.js';

async function campaignsCsv() {
  const rows = await api('/campaigns');
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [
    ['Name', 'Type', 'Landing page', 'Start', 'End', 'Status'],
    ...rows.map(r => [r.name, r.type, r.landingUrl, r.startDate, r.endDate, r.status]),
  ];
  const url = URL.createObjectURL(new Blob([lines.map(l => l.map(esc).join(',')).join('\n')], { type: 'text/csv' }));
  const link = h('a', { href: url, download: 'campaigns.csv' });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function render(section) {
  section.replaceChildren(
    ...page('Reports', 'Reports'),
    card('Download reports',
      h('p', { class: 'muted' }, 'Reports list only your own records.'),
      h('div', { class: 'actions' },
        h('button', { class: 'btn', onclick: campaignsCsv }, 'Campaigns (CSV)'),
        h('button', { class: 'btn', disabled: true }, 'Applications (CSV)'),
        h('button', { class: 'btn', disabled: true }, 'Invoices (CSV)'))),
    note('Applications and invoices can be exported once they are stored. Lead and performance reports need tracking, which is not connected yet.'));
}
