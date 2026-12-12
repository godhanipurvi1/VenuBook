import { api } from '../api.js';
import { card, qr } from '../ui/components.js';
import { esc, fdate } from '../ui/dom.js';
import { getRecent } from '../state.js';

export const home = {
  async render() {
    const [events, meta] = await Promise.all([api.get('/api/events'), api.get('/api/meta')]);
    const featured = events.filter(e => e.featured);
    const free = events.filter(e => e.price === 0);
    const recent = getRecent().map(id => events.find(e => e.id === id)).filter(Boolean).slice(0, 3);
    const hero = featured[0] || events[0];

    return `
<section class="hero">
  <div>
    <h1>Plans worth leaving the house for.</h1>
    <p class="lead">Concerts, startup pitches, street food and film nights across Gujarat. Pick your seats, pay in a few taps, and carry a QR ticket on your phone.</p>
    <form class="search" data-form="search" role="search">
      <input name="q" placeholder="Search events, venues or cities" aria-label="Search events">
      <button class="btn">Search</button>
    </form>
  </div>
  ${hero ? `<div class="stub" aria-hidden="true">
    <p class="stub-head">Admit one</p>
    <h3>${esc(hero.title)}</h3>
    <p>${fdate(hero.date)}, ${hero.time}</p>
    <p>${esc(hero.venue)}</p>
    ${qr('FDR-DEMO01')}
  </div>` : ''}
</section>

<section class="section">
  <div class="sec-head"><h2>Featured this month</h2><a href="#/explore">See all events</a></div>
  <div class="grid">${featured.map(card).join('')}</div>
</section>

<section class="section">
  <h2>Browse by category</h2>
  <div class="chips">${meta.categories.map(c => `<a class="chip" href="#/explore?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>
</section>

${recent.length ? `<section class="section">
  <div class="sec-head"><h2>Recently viewed</h2></div>
  <div class="grid">${recent.map(card).join('')}</div>
</section>` : ''}

<section class="section">
  <div class="sec-head"><h2>Free to attend</h2><a href="#/explore?price=free">See all events</a></div>
  <div class="grid">${free.map(card).join('')}</div>
</section>

<section class="section">
  <h2>Events by city</h2>
  <div class="chips">${meta.cities.map(c => `<a class="chip" href="#/explore?q=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>
</section>

<section class="section panel">
  <h2>Get event picks by email</h2>
  <p class="muted">One email a week. Unsubscribe any time.</p>
  <form class="search" data-form="newsletter" novalidate>
    <input name="email" type="email" placeholder="you@example.com" aria-label="Email address">
    <button class="btn">Subscribe</button>
  </form>
</section>

<section class="band">
  <h2>Hosting an event?</h2>
  <p>Publish your event, set ticket tiers and track sales from one place.</p>
  <a class="btn" href="#/organiser">Apply to host</a>
</section>`;
  },
};