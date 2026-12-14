// sides/sponsor/ui.js: small DOM helpers and shared pieces for the sponsor screens.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (typeof value === 'boolean' || key === 'value') el[key] = value;
    else el.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export const size = bytes => (bytes ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : '—');
export const when = ts => (ts ? new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
export const day = s => (s ? new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const badge = (text, tone = '') => h('span', { class: 'badge ' + tone }, text);
export const page = (crumb, title) => [h('div', { class: 'crumb' }, 'Sponsor / ' + crumb), h('h1', {}, title)];
export const card = (title, ...children) => h('div', { class: 'panel' }, title ? h('h3', { class: 'card-title' }, title) : null, ...children);
export const split = (...columns) => h('div', { class: 'split' }, ...columns);
export const empty = text => h('p', { class: 'empty' }, text);
export const note = text => h('p', { class: 'note' }, text);
export const field = (label, control) => h('label', {}, label, control);
export const table = (headers, rows) => h('table', {}, h('thead', {}, h('tr', {}, headers.map(t => h('th', {}, t)))), h('tbody', {}, rows));
