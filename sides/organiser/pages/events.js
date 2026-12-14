import { api, esc, fdate } from '../api.js';

const ACTIONS = {
  'Draft': [['edit', 'Edit'], ['submit', 'Submit for approval'], ['duplicate', 'Duplicate'], ['archive', 'Archive']],
  'Pending approval': [['duplicate', 'Duplicate']],
  'Published': [['pause', 'Pause sales'], ['duplicate', 'Duplicate'], ['archive', 'Archive']],
  'Paused': [['resume', 'Resume sales'], ['duplicate', 'Duplicate'], ['archive', 'Archive']],
  'Archived': [['duplicate', 'Duplicate']]
};
const DONE = {
  submit: 'Submitted. A platform admin will review it before publishing.',
  pause: 'Ticket sales paused.', resume: 'Ticket sales resumed.',
  archive: 'Event archived.', duplicate: 'Copy created as a draft.'
};
const pill = (s) => {
  const cls = { 'Draft': 'draft', 'Pending approval': 'pending', 'Paused': 'paused', 'Archived': 'archived' }[s] || '';
  return '<span class="og-pill ' + cls + '">' + esc(s) + '</span>';
};

export async function render(box, ctx) {
  async function load() {
    const list = await api('GET', '/api/organiser/events');
    const rejected = list.filter((e) => e.status === 'Draft' && e.rejectionReason);
    const rows = list.map((e) =>
      '<tr><td><strong>' + esc(e.title) + '</strong><div class="og-sub">' + esc(e.category) + ' \u00b7 ' + esc(e.city) + '</div></td>' +
      '<td>' + esc(fdate(e.date)) + ', ' + esc(e.time) + '</td><td>' + pill(e.status) + '</td>' +
      '<td>' + esc(e.sold) + ' of ' + esc(e.seats) + '</td><td>' +
      (ACTIONS[e.status] || []).map(([a, label]) =>
        '<button class="og-btn" type="button" data-a="' + a + '" data-id="' + e.id + '">' + label + '</button>').join('') +
      '</td></tr>').join('');
    box.innerHTML =
      '<div class="og-panel"><p class="og-sub">Submitted events go to a platform admin for approval before they are published.</p>' +
      (rejected.length
        ? '<div class="og-banner"><strong>Changes requested by the platform</strong>' +
          rejected.map((e) => '<div>' + esc(e.title) + ': ' + esc(e.rejectionReason) + '</div>').join('') + '</div>'
        : '') +
      (rows
        ? '<table><thead><tr><th>EVENT</th><th>DATE</th><th>STATUS</th><th>TICKETS</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<p class="og-muted">No events yet. Create your first one.</p>') +
      '<p><button class="og-btn primary" type="button" data-a="new">Create event</button></p></div>';
  }

  box.onclick = async (e) => {
    const b = e.target.closest('button[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a, id = Number(b.dataset.id);
    if (a === 'new') return ctx.go('event-form');
    if (a === 'edit') return ctx.go('event-form', id);
    if (a === 'archive' && !confirm('Archive this event? It will stop appearing as an active event.')) return;
    b.disabled = true;
    try {
      const r = await api('POST', '/api/organiser/events/' + id + '/' + a);
      ctx.toast(DONE[a]);
      if (a === 'duplicate') return ctx.go('event-form', r.event.id);
      await load();
    } catch (err) {
      ctx.toast(err.message);
      b.disabled = false;
    }
  };

  await load();
}
