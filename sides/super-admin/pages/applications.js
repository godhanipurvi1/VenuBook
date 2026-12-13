import { api, h, table, pill, when } from '../common.js';

export async function render(el) {
  const rows = await api('GET', '/api/admin/applications');
  el.append(table(['Organisation', 'Contact', 'Email', 'Type', 'Website', 'Submitted', 'Status', ''], rows.map(a => [
    a.org || '-',
    a.contact_name || '-',
    a.email || '-',
    a.org_type || '-',
    a.website || '-',
    when(a.created_at),
    pill(a.status),
    /review|pend/i.test(a.status || '')
      ? h('span', {},
          h('button', { class: 'btn sm teal', onclick: () => act(el, a.id, 'Approved') }, 'Approve'), ' ',
          h('button', { class: 'btn sm ghost', onclick: () => act(el, a.id, 'Rejected') }, 'Reject'))
      : ''
  ]), 'No applications yet. Submissions from the Host with Foyer form appear here.'));
}

async function act(el, id, status) {
  await api('PATCH', '/api/admin/applications/' + id, { status });
  el.innerHTML = '';
  await render(el);
}
