import { api } from './api.js';
import { state } from './state.js';
import { render } from './router.js';
import { renderHeader } from './ui/components.js';
import { initTheme } from './ui/theme.js';
import './handlers.js';

async function boot() {
  initTheme();
  try {
    state.user = (await api.get('/api/auth/me')).user;
  } catch {
    state.user = null;
  }
  renderHeader();
  window.addEventListener('hashchange', render);
  render();
}

boot();