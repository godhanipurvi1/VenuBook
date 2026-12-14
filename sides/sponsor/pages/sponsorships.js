import { h, page, card, table, note } from '../ui.js';

export function render(section) {
  section.replaceChildren(
    ...page('Sponsorships', 'Sponsorships'),
    card(null, table(['Package', 'Event', 'Amount', 'Status'],
      [h('tr', {}, h('td', { colspan: 4, class: 'muted' }, 'No sponsorships yet.'))])),
    note('Sponsorships are not stored in the database yet, so this list stays empty until they are.'));
}
