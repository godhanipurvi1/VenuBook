import { mount } from './main.js';

function loadGlobalStyles() {
  if (document.querySelector('link[data-foyer-global]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/styles/global.css';
  link.dataset.foyerGlobal = '';
  document.head.appendChild(link);
}

export function startSponsor(container) {
  loadGlobalStyles();
  container.classList.add('app-host');
  mount(container);
}
