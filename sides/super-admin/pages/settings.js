import { api, h } from '../common.js';

export async function render(el) {
  const s = await api('GET', '/api/admin/settings');
  const current = s.commission_pct ?? 10;
  const msg = h('p', { class: 'ok' });
  const input = h('input', { type: 'number', min: '0', max: '100', value: String(current) });
  const save = h('button', {
    class: 'btn',
    onclick: async () => {
      try {
        await api('PATCH', '/api/admin/settings', { commission_pct: Number(input.value) });
        msg.textContent = 'Saved.';
      } catch (e) {
        msg.className = 'err';
        msg.textContent = e.message;
      }
    }
  }, 'Save');

  el.append(h('div', { style: 'max-width:560px' },
    h('h2', {}, 'Platform commission'),
    h('p', { class: 'muted' }, 'Used to calculate commission and organiser payable on the dashboard. The public checkout does not apply this rate yet.'),
    h('div', { style: 'display:flex;gap:10px;align-items:end;margin-top:12px' },
      h('label', { style: 'flex:1' }, 'Commission on gross sales (%)', input),
      save),
    msg));
}
