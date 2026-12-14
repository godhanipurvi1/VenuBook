import { api, esc } from '../api.js';

export async function render(box, ctx) {
  const d = await api('GET', '/api/organiser/profile');
  const p = d.profile;
  box.innerHTML =
    '<div class="og-panel og-form"><h2>Organization</h2><form>' +
    '<label>Organization name</label><input name="name" value="' + esc(p.name) + '">' +
    '<label>Organization type</label><select name="type">' +
    d.types.map((t) => '<option' + (t === p.type ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' +
    '<label>Business email</label><input name="email" type="email" value="' + esc(p.email) + '">' +
    '<label>Business phone</label><input name="phone" value="' + esc(p.phone) + '" placeholder="+91">' +
    '<label>Website</label><input name="website" value="' + esc(p.website) + '" placeholder="https://">' +
    '<label>About your business</label><textarea name="about" rows="4">' + esc(p.about) + '</textarea>' +
    '<p class="og-err" hidden></p><button class="og-btn primary" type="submit">Save profile</button></form></div>';
  const form = box.querySelector('form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const err = form.querySelector('.og-err');
    err.hidden = true;
    try {
      await api('PUT', '/api/organiser/profile', {
        name: form.name.value, type: form.type.value, email: form.email.value,
        phone: form.phone.value, website: form.website.value, about: form.about.value });
      ctx.toast('Profile saved.');
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}
