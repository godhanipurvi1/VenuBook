import { api } from '../api.js';
import { addRecent } from '../state.js';
import { card, cover } from '../ui/components.js';
import { esc, fdate, daysTo, plural } from '../ui/dom.js';

const MAX_TICKETS = 8;

const starsHtml = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

const availability = e => {
  if (e.seatsLeft <= 0) return 'Sold out';
  if (e.seatsLeft < 20) return `Only ${plural(e.seatsLeft, 'seat')} left`;
  return 'Seats available';
};

export const event = {
  async render({ arg }) {
    const { event: e, reviews, similar, saved, reminder } =
      await api.get(`/api/events/${encodeURIComponent(arg)}`);
    addRecent(e.id);

    const maxQty = Math.min(MAX_TICKETS, e.seatsLeft);
    const avg = e.avgRating ? e.avgRating.toFixed(1) : '0.0';
    const stepper = e.seatsLeft > 0
      ? `<div class="stepper" data-id="${e.id}" data-max="${maxQty}">
           <button type="button" class="qty-dec" aria-label="Fewer tickets">−</button>
           <output id="qn" aria-live="polite">1</output>
           <button type="button" class="qty-inc" aria-label="More tickets">+</button>
         </div>
         <a class="btn" id="buy" href="#/checkout/${e.id}?qty=1">Book tickets</a>`
      : `<button class="btn" disabled>Sold out</button>`;

    return `
<section class="detail">
  ${cover(e, 'big')}
  <div>
    <p class="meta">${esc(e.category)}</p>
    <h1>${esc(e.title)}</h1>
    <ul class="facts">
      <li><b>Date</b>${fdate(e.date)}, ${e.time}</li>
      <li><b>Venue</b>${esc(e.venue)}, ${esc(e.city)}</li>
      <li><b>Price</b>${e.price === 0 ? 'Free' : '₹' + e.price.toLocaleString('en-IN')}</li>
      <li><b>Time zone</b>IST (GMT+5:30)</li>
      <li><b>Availability</b>${availability(e)}</li>
      <li><b>Starts in</b>${daysTo(e.date)}</li>
    </ul>
    <p class="desc">${esc(e.description)}</p>

    <div class="buy">${stepper}</div>
    <p class="fine">Up to ${MAX_TICKETS} tickets per order. Cancel up to 48 hours before the event. Refund timing depends on the organiser.</p>

    <div class="row gap">
      <button class="btn ghost sm" data-act="fav" data-id="${e.id}" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save to favourites'}</button>
      <button class="btn ghost sm" data-act="remind" data-id="${e.id}" aria-pressed="${reminder}">${reminder ? 'Reminder set' : 'Remind me 24 hours before'}</button>
      <button class="btn ghost sm" data-act="share">Copy link</button>
    </div>

    <section class="reviews">
      <h2>Reviews</h2>
      <p class="muted">${avg} out of 5 from ${plural(reviews.length, 'review')}</p>
      ${reviews.map(r => `<div class="review">
        <b>${esc(r.name)}</b> <span class="stars" aria-label="${r.stars} stars">${starsHtml(r.stars)}</span>
        <p>${esc(r.text)}</p>
      </div>`).join('')}
      <form class="form review-form" data-form="review" data-id="${e.id}" novalidate>
        <label>Your rating
          <select name="stars">
            ${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} star${n > 1 ? 's' : ''}</option>`).join('')}
          </select>
        </label>
        <label>Your review<textarea name="text" rows="3" required style="resize:vertical"></textarea></label>
        <p class="err" role="alert"></p>
        <button class="btn ghost">Post review</button>
      </form>
    </section>

    <section class="reviews">
      <h2>Similar events</h2>
      <div class="grid" style="margin-top:12px">${similar.map(card).join('')}</div>
    </section>
  </div>
</section>`;
  },

  mount(root) {
    const stepper = root.querySelector('.stepper');
    if (!stepper) return;

    const max = Number(stepper.dataset.max);
    const id = stepper.dataset.id;
    const out = root.querySelector('#qn');
    const buy = root.querySelector('#buy');
    let qty = 1;

    const set = n => {
      qty = Math.max(1, Math.min(max, n));
      out.textContent = qty;
      buy.href = `#/checkout/${id}?qty=${qty}`;
    };

    root.querySelector('.qty-dec').addEventListener('click', () => set(qty - 1));
    root.querySelector('.qty-inc').addEventListener('click', () => set(qty + 1));
  },
};