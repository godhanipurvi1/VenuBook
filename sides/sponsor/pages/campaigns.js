import { api } from '../api.js';
import { h, page, split, card, field, table, badge, empty, day } from '../ui.js';

const TYPES = ['Event website banner', 'Email newsletter', 'Social post'];

export async function render(section) {
  const name = h('input', { type: 'text' });
  const type = h('select', {}, TYPES.map(t => h('option', { value: t }, t)));
  const landing = h('input', { type: 'url', placeholder: 'https://' });
  const start = h('input', { type: 'date' });
  const end = h('input', { type: 'date' });
  const error = h('p', { class: 'err' });
  const list = h('div');

  async function load() {
    const rows = await api('/campaigns');
    list.replaceChildren(...(rows.length
      ? [table(['Campaign', 'Type', 'Dates', 'Status'], rows.map(c => h('tr', {},
          h('td', {}, h('strong', {}, c.name), h('div', { class: 'muted' }, c.landingUrl)),
          h('td', {}, c.type),
          h('td', {}, day(c.startDate) + ' – ' + day(c.endDate)),
          h('td', {}, badge(c.status, c.status === 'Pending approval' ? 'warn' : 'ok')))))]
      : [empty('No campaigns yet.')]));
  }

  async function submit() {
    error.textContent = '';
    try {
      await api('/campaigns', {
        name: name.value,
        type: type.value,
        landingUrl: landing.value,
        startDate: start.value,
        endDate: end.value,
      });
      name.value = '';
      landing.value = '';
      start.value = '';
      end.value = '';
      await load();
    } catch (e) {
      error.textContent = e.message;
    }
  }

  section.replaceChildren(
    ...page('Campaigns', 'Campaigns'),
    split(
      card('Request a campaign',
        field('Campaign name', name),
        field('Campaign type', type),
        field('Landing page (https)', landing),
        field('Start date', start),
        field('End date', end),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: submit }, 'Submit for approval')),
        error),
      card('Your campaigns', list)));
  await load();
}
