import { api } from '../api.js';
import { state } from '../state.js';
import { $, esc, fmt, fdate, plural } from '../ui/dom.js';
import { pageHead, qr } from '../ui/components.js';

const MAX_TICKETS = 8;

// Server-side price preview. The server recalculates on booking, so this is display only.
async function quote(form) {
  return api.post('/api/bookings/quote', {
    eventId: Number(form.dataset.id),
    qty: Number(form.dataset.qty),
    coupon: form.elements.coupon.value,
  });
}

function paintSummary(q) {
  $('#sub').textContent = fmt(q.subtotal);
  $('#fee').textContent = fmt(q.fee);
  $('#disc').textContent = q.discount ? '−' + fmt(q.discount) : '₹0';
  $('#total').textContent = fmt(q.total);
  $('#pay').textContent = q.total ? `Pay ${fmt(q.total)}` : 'Confirm booking';
  $('#coupon-msg').textContent = q.couponMessage;
}

export const checkout = {
  async render({ arg, query }) {
    const { event: e } = await api.get(`/api/events/${encodeURIComponent(arg)}`);
    const requested = Number(query.get('qty')) || 1;
    const qty = Math.max(1, Math.min(MAX_TICKETS, e.seatsLeft, requested));
    if (e.seatsLeft <= 0) {
      return `<section class="notfound"><h1>Sold out</h1><p class="muted">${esc(e.title)} has no seats left.</p>
              <a class="btn" href="#/explore">Explore events</a></section>`;
    }

    const paid = e.price > 0;
    const q = await api.post('/api/bookings/quote', { eventId: e.id, qty, coupon: '' });
    const u = state.user;

    return pageHead('Checkout', 'Review your order and pay securely.') + `
<div class="checkout">
  <form class="panel form" data-form="checkout" data-id="${e.id}" data-qty="${qty}" data-paid="${paid ? 1 : 0}" novalidate>
    <h2>${paid ? 'Payment' : 'Confirm your seats'}</h2>
    <label>Full name<input name="name" value="${esc(u.name)}" required></label>
    <label>Email<input name="email" type="email" value="${esc(u.email)}" required></label>
    ${paid ? `
    <label>Card number<input name="card" inputmode="numeric" autocomplete="cc-number" placeholder="4111 1111 1111 1111"></label>
    <div class="two">
      <label>Expiry<input name="exp" placeholder="MM/YY"></label>
      <label>CVV<input name="cvv" inputmode="numeric" placeholder="123"></label>
    </div>` : ''}
    <label>Coupon code<input name="coupon" placeholder="Try FOYER10"></label>
    <p class="fine" id="coupon-msg" aria-live="polite"></p>
    <p class="err" role="alert"></p>
    <button class="btn wide" id="pay">${q.total ? `Pay ${fmt(q.total)}` : 'Confirm booking'}</button>
    <p class="fine">Demo checkout. No real payment is taken.</p>
  </form>

  <aside class="panel summary">
    <p class="meta">${esc(e.category)}</p>
    <h3>${esc(e.title)}</h3>
    <p class="muted">${fdate(e.date)}, ${e.time}</p>
    <div class="line"><span>${plural(qty, 'ticket')} × ${fmt(e.price)}</span><span id="sub">${fmt(q.subtotal)}</span></div>
    <div class="line"><span>Booking fee</span><span id="fee">${fmt(q.fee)}</span></div>
    <div class="line"><span>Coupon</span><span id="disc">₹0</span></div>
    <div class="line total"><b>Total</b><b id="total">${fmt(q.total)}</b></div>
  </aside>
</div>`;
  },

  mount(root) {
    const form = root.querySelector('form[data-form="checkout"]');
    if (!form) return;
    let timer;
    form.elements.coupon.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          paintSummary(await quote(form));
        } catch (err) {
          $('#coupon-msg').textContent = err.message;
        }
      }, 300);
    });
  },
};

export const confirmPage = {
  async render({ arg }) {
    const { booking: b } = await api.get(`/api/bookings/${encodeURIComponent(arg)}`);
    const e = b.event;
    const cancelled = b.status === 'Cancelled';

    return `
<section class="panel confirm">
  <h1>${cancelled ? 'This booking was cancelled.' : "You're going."}</h1>
  <p class="muted">${cancelled
    ? `Your refund for ${esc(e.title)} is queued. Check Payment history for details.`
    : `Your seats for ${esc(e.title)} are booked. A copy is ready in My tickets.`}</p>
  <div class="ticket">
    <div class="ticket-info">
      <h3>${esc(e.title)}</h3>
      <p>${fdate(e.date)}, ${e.time}</p>
      <p class="muted">${esc(e.venue)}</p>
      <p><b>${plural(b.qty, 'ticket')}</b> | Ref ${esc(b.ref)}</p>
    </div>
    ${qr(b.ref)}
  </div>
  <div class="row gap" style="justify-content:center">
    <a class="btn" href="#/tickets">View my tickets</a>
    <a class="btn ghost" href="#/explore">Keep exploring</a>
  </div>
</section>`;
  },
};