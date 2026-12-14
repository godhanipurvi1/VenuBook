import { api } from '../api.js';
import { h, page, split, card, field, badge, empty, when } from '../ui.js';

const CATEGORIES = ['Application', 'Payment', 'Campaign', 'Account', 'Other'];
const PRIORITIES = ['Low', 'Normal', 'High'];

export async function render(section) {
  const category = h('select', {}, CATEGORIES.map(c => h('option', { value: c }, c)));
  const priority = h('select', {}, PRIORITIES.map(p => h('option', { value: p }, p)));
  priority.value = 'Normal';
  const description = h('textarea', { rows: 5 });
  const error = h('p', { class: 'err' });
  const list = h('div');

  async function load() {
    const rows = await api('/support');
    list.replaceChildren(...(rows.length
      ? rows.map(r => h('div', { class: 'msg' },
          h('div', { class: 'msg-head' },
            h('strong', {}, r.category),
            badge(r.priority, r.priority === 'High' ? 'bad' : 'neutral'),
            badge(r.status)),
          h('p', { class: 'msg-body' }, r.description),
          h('div', { class: 'muted' }, when(r.createdAt))))
      : [empty('No requests yet.')]));
  }

  async function send() {
    error.textContent = '';
    try {
      await api('/support', {
        category: category.value,
        priority: priority.value,
        description: description.value,
      });
      description.value = '';
      await load();
    } catch (e) {
      error.textContent = e.message;
    }
  }

  section.replaceChildren(
    ...page('Support', 'Support'),
    split(
      card('Raise a support request',
        field('Category', category),
        field('Priority', priority),
        field('Description', description),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: send }, 'Send request')),
        error),
      card('Your requests', list)));
  await load();
}
