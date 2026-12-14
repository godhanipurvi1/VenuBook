import { api } from '../api.js';
import { h, page, split, card, field, badge, empty, note, when } from '../ui.js';

export async function render(section) {
  const inbox = h('div');
  const subject = h('input', { type: 'text' });
  const body = h('textarea', { rows: 5 });
  const error = h('p', { class: 'err' });

  async function load() {
    const rows = await api('/messages');
    inbox.replaceChildren(...(rows.length
      ? rows.map(m => {
          const fromOrganiser = m.direction === 'inbound';
          const unread = fromOrganiser && !m.readAt;
          return h('div', { class: 'msg' },
            h('div', { class: 'msg-head' },
              unread ? badge('New', 'brand') : null,
              h('strong', {}, m.subject),
              h('span', { class: 'muted' }, (fromOrganiser ? 'from organiser' : 'sent by you') + ' · ' + when(m.createdAt))),
            h('p', { class: 'msg-body' }, m.body),
            unread
              ? h('button', {
                  class: 'btn ghost sm',
                  onclick: async () => { await api(`/messages/${m.id}/read`, {}); await load(); },
                }, 'Mark read')
              : null);
        })
      : [empty('No messages yet.')]));
  }

  async function send() {
    error.textContent = '';
    try {
      await api('/messages', { subject: subject.value, body: body.value });
      subject.value = '';
      body.value = '';
      await load();
    } catch (e) {
      error.textContent = e.message;
    }
  }

  section.replaceChildren(
    ...page('Messages', 'Messages'),
    split(
      card('Inbox', inbox),
      card('Message the organiser',
        field('Subject', subject),
        field('Message', body),
        h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: send }, 'Send')),
        error)));
  await load();
}
