// Session state kept in memory. The server is the source of truth for user data.
export const state = {
  user: null,
  returnTo: null,
};

// Small client-side preferences: theme and recently viewed events.
const KEY = 'foyer:';

export const prefs = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(KEY + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(KEY + key, JSON.stringify(value));
    } catch {
      // Storage can be blocked (private mode, for example). The app still works.
    }
  },
};

export const getRecent = () => prefs.get('recent', []);

export function addRecent(eventId) {
  const rest = getRecent().filter(id => id !== eventId);
  prefs.set('recent', [eventId, ...rest].slice(0, 6));
}