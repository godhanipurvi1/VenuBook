import { api } from '../api.js';
import { h, page, split, card, field, table, empty, note, size, when } from '../ui.js';

const TYPES = ['Company logo', 'Banner', 'Brochure'];

export async function render(section) {
  const name = h('input', { type: 'text' });
  const type = h('select', {}, TYPES.map(t => h('option', { value: t }, t)));
  const file = h('input', { type: 'file' });
  const error = h('p', { class: 'err' });
  const list = h('div');

  async function load() {
    const rows = await api('/assets');
    list.replaceChildren(...(rows.length
      ? [table(['Name', 'Type', 'File', 'Uploaded'], rows.map(a => h('tr', {},
          h('td', {}, h('strong', {}, a.name)),
          h('td', {}, a.type),
          h('td', {}, a.fileName + ' (' + size(a.fileSize) + ')'),
          h('td', {}, when(a.createdAt)))))]
      : [empty('No assets uploaded yet.')]));
  }

  async function submit() {
    error.textContent = '';
    const picked = file.files[0];
    try {
      await api('/assets', {
        name: name.value,
        type: type.value,
        fileName: picked ? picked.name : '',
        fileSize: picked ? picked.size : 0,
      });
      name.value = '';
      file.value = '';
      await load();
    } catch (e) {
      error.textContent = e.message;
    }
  }

  section.replaceChildren(
    ...page('Brand assets', 'Brand assets'),
    split(
      card('Upload a brand asset',
        field('Asset name', name),
        field('Type', type),
        field('File', file),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: submit }, 'Submit asset')),
        error,
        note('This records the file name and size only. Uploaded files are not stored yet.')),
      card('Your assets', list)));
  await load();
}
