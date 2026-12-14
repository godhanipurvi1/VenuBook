import { api } from '../api.js';
import { h, page, split, card, field, badge, note } from '../ui.js';

const DOCS = ['GST registration', 'Company registration', 'Company brochure'];

export async function render(section) {
  const p = (await api('/me')).profile || {};
  const input = (value, type = 'text') => h('input', { type, value: value || '' });
  const fields = {
    name: input(p.name),
    category: input(p.category),
    website: input(p.website),
    email: input(p.email, 'email'),
    phone: input(p.phone),
    city: input(p.city),
  };
  const description = h('textarea', { rows: 4, value: p.description || '' });
  const saved = h('p', { class: 'muted' });
  const error = h('p', { class: 'err' });
  const docError = h('p', { class: 'err' });

  async function save() {
    saved.textContent = '';
    error.textContent = '';
    try {
      const body = { description: description.value };
      Object.entries(fields).forEach(([key, box]) => { body[key] = box.value; });
      await api('/profile', body, 'PATCH');
      saved.textContent = 'Saved.';
    } catch (e) {
      error.textContent = e.message;
    }
  }

  const docs = p.docs || [];
  const checks = DOCS.map(d => ({ name: d, box: h('input', { type: 'checkbox', value: d, checked: docs.includes(d) }) }));

  async function submitDocs() {
    docError.textContent = '';
    try {
      await api('/documents', { docs: checks.filter(c => c.box.checked).map(c => c.name) });
      saved.textContent = 'Documents submitted.';
    } catch (e) {
      docError.textContent = e.message;
    }
  }

  section.replaceChildren(
    ...page('Company profile', 'Company profile'),
    split(
      card('Company profile',
        field('Company name', fields.name),
        field('Business category', fields.category),
        field('Website', fields.website),
        field('Company email', fields.email),
        field('Phone', fields.phone),
        field('City', fields.city),
        field('Description', description),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: save }, 'Save profile')),
        saved,
        error),
      card('Verification',
        h('p', {}, 'Status: ', badge(docs.length ? 'Submitted' : 'Not submitted', docs.length ? 'ok' : 'warn')),
        ...checks.map(c => h('label', { class: 'check' }, c.box, c.name)),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: submitDocs }, 'Submit documents for verification')),
        docError,
        note('Documents are recorded by name here. A platform admin reviews them in the live system.'))));
}
