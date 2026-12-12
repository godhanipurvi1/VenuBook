import { api } from '../api.js';
import { card, toast } from '../ui/components.js';
import { $, esc } from '../ui/dom.js';

const option = (value, label, selected) =>
  `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;

export const explore = {
  async render({ query }) {
    const meta = await api.get('/api/meta');
    const cat = query.get('cat') || 'All';
    const price = query.get('price') || 'all';
    const city = query.get('city') || 'All';

    return `
<section class="page-head">
  <h1>Explore events</h1>
  <p class="muted">Filter by what you're in the mood for.</p>
</section>
<div class="controls" id="controls">
  <input id="q" type="search" placeholder="Search by name, city or venue"
         value="${esc(query.get('q') || '')}" aria-label="Search events">
  <select id="cat" aria-label="Category">
    ${option('All', 'All', cat)}${meta.categories.map(c => option(c, c, cat)).join('')}
  </select>
  <select id="price" aria-label="Price">
    ${option('all', 'Any price', price)}${option('free', 'Free', price)}
    ${option('low', 'Under ₹500', price)}${option('high', '₹500 and above', price)}
  </select>
  <select id="city" aria-label="City">
    ${option('All', 'All cities', city)}${meta.cities.map(c => option(c, c, city)).join('')}
  </select>
  <select id="sort" aria-label="Sort">
    <option value="date">Soonest first</option>
    <option value="price">Lowest price</option>
    <option value="popular">Most reviewed</option>
  </select>
</div>
<div class="grid" id="grid" aria-live="polite"></div>`;
  },

  mount() {
    const controls = $('#controls');
    const grid = $('#grid');
    let timer;
    let latest = 0; // Ignore responses for filters that are no longer current.

    async function load() {
      const mine = ++latest;
      const params = new URLSearchParams({
        q: $('#q').value.trim(),
        category: $('#cat').value,
        price: $('#price').value,
        city: $('#city').value,
        sort: $('#sort').value,
      });
      try {
        const list = await api.get(`/api/events?${params}`);
        if (mine !== latest) return;
        grid.innerHTML = list.length
          ? list.map(card).join('')
          : `<div class="empty" style="grid-column:1/-1">
               <h3>No events match those filters.</h3>
               <p>Try another category or clear the search.</p>
             </div>`;
      } catch (err) {
        toast(err.message);
      }
    }

    controls.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(load, 200);
    });
    controls.addEventListener('change', load);
    load();
  },
};