import { api } from '../api.js';
import { card, emptyState, pageHead } from '../ui/components.js';
import { esc, plural } from '../ui/dom.js';

const listPage = (title, sub, list) =>
  pageHead(title, sub) + (list.length
    ? `<div class="grid">${list.map(card).join('')}</div>`
    : emptyState('Nothing here yet.', 'Check back soon.'));

export const about = {
  render: () => `
<section class="page-head">
  <h1>We make going out easier.</h1>
  <p class="lead">Foyer connects independent organisers with people who want to show up for them. Our goal is simple: finding a good evening should take less time than the evening itself.</p>
</section>
<section class="two-col">
  <div><h2>What we care about</h2><p class="muted">Fair ticket prices, clear seat counts, and a checkout that finishes before the doors open.</p></div>
  <div><h2>Who runs it</h2><p class="muted">A small team of organisers, designers and engineers working across Gujarat.</p></div>
</section>`,
};

export const faq = {
  async render() {
    const items = await api.get('/api/faq');
    return pageHead('Frequently asked questions') + `<div class="faq">${items.map(i => `
      <details class="panel"><summary>${esc(i.question)}</summary><p>${esc(i.answer)}</p></details>`).join('')}</div>`;
  },
};

export const contact = {
  render: () => pageHead('Contact us', "Questions about a booking or an event? Send a message and we'll reply within one working day.") + `
<div class="panel narrow">
  <form class="form" data-form="contact" novalidate>
    <label>Your name<input name="name" autocomplete="name" required></label>
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>Topic
      <select name="topic">
        <option>Booking help</option><option>Refunds</option><option>Hosting an event</option><option>Something else</option>
      </select>
    </label>
    <label>Message<textarea name="message" rows="5" required style="resize:vertical"></textarea></label>
    <p class="err" role="alert"></p>
    <button class="btn">Send message</button>
  </form>
</div>`,
};

export const legal = {
  render: () => `
<section class="page-head"><h1>Privacy and terms</h1><p class="muted">Last updated 9 December 2026. Placeholder text for this prototype.</p></section>
<section class="prose">
  <h2 id="privacy">Privacy policy</h2>
  <p>We collect your name, email and phone number to manage bookings. Payment details are handled by our payment partner and are not stored on Foyer servers.</p>
  <h2 id="terms">Terms of use</h2>
  <p>Tickets are valid for the date and time shown. Organisers may change venues with notice. Misuse of QR codes may lead to account suspension.</p>
</section>`,
};

export const organiser = {
  async render() {
    const { application: app } = await api.get('/api/organiser/mine');

    if (app) {
      return `<section class="page-head"><h1>Application received</h1></section>
<div class="panel narrow">
  <span class="status">${esc(app.status)}</span>
  <h3 class="gap-sm">${esc(app.org)}</h3>
  <p class="muted">We review applications within three working days and email ${esc(app.email)} with the outcome.</p>
  <p class="fine">Only approved organisers can publish events.</p>
</div>`;
    }

    return pageHead('Host with Foyer', 'Tell us about your organisation. Once approved, you can publish events and track ticket sales.') + `
<div class="panel narrow">
  <form class="form" data-form="organiser" novalidate>
    <label>Organisation name<input name="org" required></label>
    <label>Contact name<input name="name" required></label>
    <label>Email<input name="email" type="email" required></label>
    <label>Organisation type
      <select name="type">
        <option>Company</option><option>Non-profit</option><option>Individual or freelance</option><option>Government or institution</option>
      </select>
    </label>
    <label>Website (optional)<input name="site" placeholder="https://"></label>
    <label>About your events<textarea name="about" rows="4" required style="resize:vertical"></textarea></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Submit application</button>
  </form>
  <p class="fine">Identity and bank details would be collected through a verified onboarding flow. Not collected in this prototype.</p>
</div>`;
  },
};

export const upcoming = {
  async render() {
    return listPage('Upcoming events', 'Everything coming up, soonest first.', await api.get('/api/events?sort=date'));
  },
};

export const featured = {
  async render() {
    return listPage('Featured events', 'Hand-picked by our team this month.', await api.get('/api/events?featured=1'));
  },
};

export const categories = {
  async render() {
    const [meta, events] = await Promise.all([api.get('/api/meta'), api.get('/api/events')]);
    const tiles = meta.categories.map(c => {
      const n = events.filter(e => e.category === c).length;
      return `<a class="card cat-tile" href="#/explore?cat=${encodeURIComponent(c)}">
        <div class="card-body"><h3>${esc(c)}</h3><p class="muted">${plural(n, 'event')}</p></div>
      </a>`;
    }).join('');
    return pageHead('Event categories', "Pick a category to see what's on.") + `<div class="grid">${tiles}</div>`;
  },
};

export const checkin = {
  render: () => pageHead('Check-in', "Staff only. Enter the booking reference from the attendee's ticket.") + `
<div class="panel narrow">
  <form class="form" data-form="checkin" novalidate>
    <label>Booking reference<input name="ref" placeholder="FDR1A2B3C" autocomplete="off"></label>
    <button class="btn wide">Validate ticket</button>
  </form>
  <div id="result" class="gap" aria-live="polite"></div>
  <p class="fine">Camera scanning and offline sync are not in this prototype.</p>
</div>`,
};

export const staffOnly = {
  render: () => `<section class="notfound">
    <h1>Staff only</h1>
    <p class="muted">Check-in is for event staff.</p>
    <a class="btn" href="#/">Back to home</a>
  </section>`,
};

export const notFound = {
  render: () => `<section class="notfound">
    <h1>This page wandered off.</h1>
    <p class="muted">The link may be old, or the event may have ended.</p>
    <a class="btn" href="#/">Back to home</a>
  </section>`,
};

export const errorView = message => `<section class="notfound">
  <h1>Something went wrong.</h1>
  <p class="muted">${esc(message)}</p>
  <a class="btn" href="#/">Back to home</a>
</section>`;