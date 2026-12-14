import { api } from '../api.js';
import { h, page, card, split, empty, note, badge, when } from '../ui.js';

function tile(value, label) {
  const na = value === null;
  return h('div', { class: 'card' },
    h('div', { class: na ? 'n na' : 'n' }, na ? 'Not connected yet' : String(value)),
    h('div', { class: 'l' }, label));
}

export async function render(section) {
  const [d, messages] = await Promise.all([api('/dashboard'), api('/messages')]);
  const recent = messages.slice(0, 3).map(m => h('div', { class: 'msg' },
    h('div', { class: 'msg-head' }, h('strong', {}, m.subject), m.readAt ? null : badge('New', 'brand')),
    h('div', { class: 'muted' }, when(m.createdAt))));

  section.replaceChildren(
    ...page('Dashboard', 'Dashboard'),
    h('div', { class: 'grid' },
      tile(d.applications, 'Total applications'),
      tile(d.sponsorships, 'Active sponsorships'),
      tile(d.invoices, 'Outstanding invoices'),
      tile(d.campaignsTotal, 'Campaigns'),
      tile(d.campaignsPending, 'Campaigns awaiting approval'),
      tile(d.supportOpen, 'Open support requests'),
      tile(d.messagesUnread, 'Unread messages')),
    h('div', { class: 'grid' },
      tile('Not tracked yet', 'Impressions'),
      tile('Not tracked yet', 'Clicks'),
      tile('Not tracked yet', 'QR scans'),
      tile('Not tracked yet', 'Leads')),
    note('Impressions, clicks, QR scans and leads need campaign tracking, which is not connected yet.'),
    split(
      card('Recent applications', empty('Applications are not stored yet, so none are listed.')),
      card('Messages', ...(recent.length ? recent : [empty('No messages yet.')]))));
}
