import { h, page, card, table, note } from '../ui.js';

export function render(section) {
  section.replaceChildren(
    ...page('Applications', 'Applications'),
    card(null, table(['Package', 'Event', 'Submitted', 'Status'],
      [h('tr', {}, h('td', { colspan: 4, class: 'muted' }, 'No applications yet.'))])),
    note('Applications are not stored in the database yet, so this list stays empty until they are.'));
}
