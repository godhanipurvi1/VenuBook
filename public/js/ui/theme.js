import { prefs } from '../state.js';
import { $ } from './dom.js';

export const isDark = () => document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === 'dark'
  : matchMedia('(prefers-color-scheme: dark)').matches;

export function paintThemeButton() {
  const btn = $('#theme');
  if (!btn) return;
  const dark = isDark();
  btn.textContent = dark ? '☀️' : '🌙';
  btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  btn.setAttribute('aria-pressed', String(dark));
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  prefs.set('theme', theme);
  paintThemeButton();
}

export function initTheme() {
  const saved = prefs.get('theme', null);
  if (saved) document.documentElement.dataset.theme = saved;
  paintThemeButton();
}