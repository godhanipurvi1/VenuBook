import { state } from '../state.js';
import { api } from '../api.js';
import { pageHead } from '../ui/components.js';
import { esc } from '../ui/dom.js';

const BIO_MAX = 280;

const initial = name => (name || '?').trim().charAt(0).toUpperCase();

export const profile = {
  render() {
    const u = state.user;
    if (!u) {
      return pageHead('Your profile', 'Log in to see your profile.') +
        `<div class="panel"><a class="btn" href="#/login">Log in</a></div>`;
    }

    return pageHead('Your profile', 'This is how other guests and organisers see you.') + `
<div class="two-col">
  <section class="panel">
    <h3>Public profile</h3>
    <div class="profile-head">
      <div class="avatar big" aria-hidden="true">${esc(initial(u.name))}</div>
      <div>
        <b>${esc(u.name || 'Add your name')}</b>
        <p class="muted" style="margin:4px 0 0">${u.city ? esc(u.city) : 'Add your city'}</p>
      </div>
    </div>
    <p style="margin:14px 0 0">${u.bio
      ? esc(u.bio)
      : '<span class="muted">Add a line about what you enjoy.</span>'}</p>
    <div class="row" style="margin-top:18px">
      <a class="btn ghost sm" href="#/tickets">My tickets</a>
    </div>
  </section>

  <section class="panel">
    <h3>Edit details</h3>
    <form class="form" data-form="profile-edit" novalidate>
      <label>Full name
        <input name="name" value="${esc(u.name || '')}" maxlength="80" required>
      </label>
      <label>Email
        <input value="${esc(u.email || '')}" disabled>
      </label>
      <label>Phone
        <input name="phone" value="${esc(u.phone || '')}" placeholder="+91 98xxx xxxxx" inputmode="tel">
      </label>
      <label>City
        <input name="city" value="${esc(u.city || '')}" placeholder="Ahmedabad" maxlength="60">
      </label>
      <label>About you
        <textarea name="bio" rows="3" maxlength="${BIO_MAX}" style="resize:vertical">${esc(u.bio || '')}</textarea>
      </label>
      <p class="err" role="alert"></p>
      <p class="ok" role="status" style="color:var(--teal);font-weight:700;margin:0;min-height:1.2em"></p>
      <button class="btn" type="submit">Save changes</button>
    </form>
  </section>
</div>`;
  },

  mount(main) {
    const form = main.querySelector('[data-form="profile-edit"]');
    if (!form) return;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = form.querySelector('.err');
      const ok = form.querySelector('.ok');
      const btn = form.querySelector('button[type="submit"]');

      const body = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        city: form.elements.city.value.trim(),
        bio: form.elements.bio.value.trim().slice(0, BIO_MAX),
      };

      err.textContent = '';
      ok.textContent = '';

      if (!body.name) {
        err.textContent = 'Please enter your name.';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Saving…';

      try {
        const { user } = await api.patch('/api/me/profile', body);
        Object.assign(state.user, user || body);
        ok.textContent = 'Profile saved.';
        window.dispatchEvent(new Event('hashchange'));
      } catch (ex) {
        err.textContent = ex.message || 'Could not save your profile. Please try again.';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Save changes';
      }
    });
  },
};
