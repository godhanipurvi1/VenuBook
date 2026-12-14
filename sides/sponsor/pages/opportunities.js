import { api } from '../api.js';
import { h, page, card, table, empty, note } from '../ui.js';

export async function render(section) {
  const events = await api('/opportunities');
  const rows = events.map(e => h('tr', {},
    h('td', {},
      h('strong', {}, e.title),
      h('div', { class: 'muted' }, [e.city, e.venue].filter(Boolean).join(' · '))),
    h('td', {}, e.date || '—'),
    h('td', {}, e.category || '—'),
    h('td', {}, h('button', { class: 'btn sm', disabled: true }, 'View packages'))));

  section.replaceChildren(
    ...page('Opportunities', 'Opportunities'),
    card(null, events.length
      ? table(['Event', 'Date', 'Category', ''], rows)
      : empty('No events are open for sponsorship yet.')),
    note('Packages are not set up yet, so they cannot be viewed. Audience figures are not stored yet.'));
}
