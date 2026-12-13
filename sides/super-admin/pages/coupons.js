import { api, h, table, pill, money } from '../common.js';

export async function render(el) {
  const rows = await api('GET', '/api/admin/coupons');
  el.append(table(['Code', 'Discount', 'Minimum order', 'Usage', 'Status', ''], rows.map(c => [
    h('b', {}, c.code),
    c.kind === 'percent' ? c.value + '% off' : money(c.value) + ' off',
    c.min_subtotal ? money(c.min_subtotal) : 'None',
    c.first_booking_only ? 'First booking only' : 'Any booking',
    pill(c.active ? 'Enabled' : 'Disabled'),
    h('span', {},
      h('button', { class: 'btn sm ghost', onclick: () => toggle(el, c) }, c.active ? 'Disable' : 'Enable'), ' ',
      h('button', { class: 'btn sm ghost', onclick: () => remove(el, c) }, 'Delete'))
  ]), 'No coupons yet.'));

  const code = h('input', { placeholder: 'SUMMER15' });
  const type = h('select', {}, h('option', { value: 'percent' }, 'Percent'), h('option', { value: 'flat' }, 'Flat (\u20B9)'));
  const value = h('input', { type: 'number', placeholder: 'Value' });
  const minOrder = h('input', { type: 'number', value: '0' });
  const first = h('input', { type: 'checkbox' });
  const msg = h('p', { class: 'err' });
  const addBtn = h('button', {
    class: 'btn',
    onclick: async () => {
      try {
        await api('POST', '/api/admin/coupons', {
          code: code.value,
          type: type.value,
          value: value.value,
          minOrder: minOrder.value,
          firstBookingOnly: first.checked
        });
        el.innerHTML = '';
        await render(el);
      } catch (e) { msg.textContent = e.message; }
    }
  }, 'Add coupon');

  el.append(
    h('h2', { style: 'margin-top:22px' }, 'Add a coupon'),
    h('div', { class: 'form-grid' },
      h('label', {}, 'Code', code),
      h('label', {}, 'Type', type),
      h('label', {}, 'Value', value),
      h('label', {}, 'Minimum order (\u20B9)', minOrder),
      h('label', {}, first, ' First booking only'),
      addBtn),
    msg,
    h('p', { class: 'note' }, 'Changes apply to new checkouts on the public site.'));
}

async function toggle(el, c) {
  await api('PATCH', '/api/admin/coupons/' + encodeURIComponent(c.code), { active: !c.active });
  el.innerHTML = '';
  await render(el);
}

async function remove(el, c) {
  if (!confirm('Delete coupon ' + c.code + '?')) return;
  await api('DELETE', '/api/admin/coupons/' + encodeURIComponent(c.code));
  el.innerHTML = '';
  await render(el);
}
