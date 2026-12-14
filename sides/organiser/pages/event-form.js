import { api, esc, CATS } from '../api.js';

export async function render(box, ctx) {
  let ev = null;
  if (ctx.arg) {
    const list = await api('GET', '/api/organiser/events');
    ev = list.find((e) => e.id === Number(ctx.arg));
    if (!ev) { box.innerHTML = '<p class="og-err">Event not found.</p>'; return; }
    if (ev.status !== 'Draft') { box.innerHTML = '<p class="og-err">Only drafts can be edited.</p>'; return; }
  }
  const v = (k, d) => esc(ev && ev[k] != null ? ev[k] : (d == null ? '' : d));
  box.innerHTML =
    '<form class="og-panel og-form" novalidate>' +
    (ev && ev.rejectionReason ? '<div class="og-banner"><strong>Changes requested:</strong> ' + esc(ev.rejectionReason) + '</div>' : '') +
    '<h2>' + (ev ? 'Edit draft' : 'New event') + '</h2>' +
    '<label>Event title</label><input name="title" value="' + v('title') + '">' +
    '<div class="og-grid">' +
    '<div><label>Category</label><select name="category">' +
    CATS.map((c) => '<option' + (ev && ev.category === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
    '<div><label>City</label><input name="city" value="' + v('city') + '"></div>' +
    '<div><label>Venue</label><input name="venue" value="' + v('venue') + '"></div>' +
    '<div><label>Date</label><input name="date" type="date" value="' + v('date') + '"></div>' +
    '<div><label>Start time</label><input name="time" type="time" value="' + v('time') + '"></div></div>' +
    '<label>Description</label><textarea name="description">' + v('description') + '</textarea>' +
    '<div class="og-grid"><div><label>Ticket price (\u20b9)</label><input name="price" type="number" min="0" step="1" value="' + v('price', 0) + '"></div>' +
    '<div><label>Number of seats</label><input name="seats" type="number" min="1" step="1" value="' + v('seats') + '"></div></div>' +
    '<p class="og-sub">One ticket type for now. Multiple ticket types are not live yet.</p>' +
    '<p class="og-err" hidden></p>' +
    '<button class="og-btn primary" type="submit">' + (ev ? 'Save draft' : 'Save as draft') + '</button> ' +
    '<button class="og-btn" type="button" data-cancel>Cancel</button>' +
    '<p class="og-sub">New events start as drafts. Submit them from My events when they are ready.</p></form>';

  const form = box.querySelector('form');
  const err = form.querySelector('.og-err');
  form.querySelector('[data-cancel]').onclick = () => ctx.go('events');
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    const f = form.elements;
    const body = {
      title: f.title.value.trim(), category: f.category.value, city: f.city.value.trim(), venue: f.venue.value.trim(),
      date: f.date.value, time: f.time.value, description: f.description.value.trim(),
      seats: Number(f.seats.value), price: Number(f.price.value || 0)
    };
    try {
      await api(ev ? 'PATCH' : 'POST', '/api/organiser/events' + (ev ? '/' + ev.id : ''), body);
      ctx.toast(ev ? 'Draft saved.' : 'Draft created.');
      ctx.go('events');
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
