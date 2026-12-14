import { api, esc } from '../api.js';
import { fdate, ensureStyles } from './ui.js';

const TABS = [['overview', 'Overview'], ['schedule', 'Schedule'], ['tasks', 'Tasks'], ['team', 'Team and check-in'], ['incidents', 'Incidents'], ['changes', 'Change requests'], ['closure', 'Closure']];
const LOAD = {
  schedule: () => import('./schedule.js'),
  tasks: () => import('./tasks.js'),
  team: () => import('./team.js'),
  incidents: () => import('./incidents.js'),
  changes: () => import('./changes.js'),
  closure: () => import('./closure.js')
};

function overview(body, d, t) {
  const e = d.event, s = d.stats;
  body.innerHTML = '<div class="em-two"><div class="em-panel"><h2>Event summary</h2><dl class="em-facts">' +
    '<dt>Date</dt><dd>' + esc(fdate(e.date)) + ', ' + esc(e.time) + '</dd>' +
    '<dt>Venue</dt><dd>' + esc(e.venue) + ', ' + esc(e.city) + '</dd>' +
    '<dt>Category</dt><dd>' + esc(e.category) + '</dd>' +
    '<dt>Status</dt><dd><span class="em-pill">' + esc(e.status) + '</span></dd>' +
    '<dt>Tickets</dt><dd>' + e.sold + ' sold of ' + e.seats + '</dd>' +
    '<dt>Checked in</dt><dd>' + e.checkedIn + ' of ' + e.sold + '</dd>' +
    '<dt>About</dt><dd>' + esc(e.description || 'No description.') + '</dd></dl></div>' +
    '<div class="em-panel"><h2>Operational status</h2>' +
    '<p>Open tasks: ' + e.openTasks + ' (' + s.overdue + ' overdue) &middot; Open incidents: ' + s.openIncidents + '</p>' +
    '<p><button class="em-btn primary" data-go="tasks" type="button">Tasks</button> <button class="em-btn" data-go="schedule" type="button">Schedule</button> <button class="em-btn" data-go="team" type="button">Check-in staff</button></p></div></div>';
  body.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => t.go(b.dataset.go); });
}

export async function render(box, ctx) {
  ensureStyles();
  const id = ctx.arg;
  const base = '/api/manager/events/' + encodeURIComponent(id);
  let tab = 'overview', d = null;
  const load = async () => { d = await api('GET', base + '/workspace'); };

  async function show() {
    const e = d.event;
    box.innerHTML = '<button class="em-link em-back" type="button">&larr; My assigned events</button>' +
      '<div class="em-banner"><b>' + esc(e.title) + '</b><span>' + esc(fdate(e.date)) + ', ' + esc(e.time) + ' &middot; ' + esc(e.venue) + ', ' + esc(e.city) + '</span></div>' +
      '<div class="em-tabs">' + TABS.map(([k, l]) => '<button class="em-tab' + (k === tab ? ' on' : '') + '" data-tab="' + k + '" type="button">' + esc(l) + '</button>').join('') + '</div><div class="em-tabbody"></div>';
    box.querySelector('.em-back').onclick = () => ctx.go('events');
    box.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; show(); }; });
    const body = box.querySelector('.em-tabbody');
    const t = {
      id, base, toast: ctx.toast,
      go: (k) => { tab = k; show(); },
      reload: async () => { await load(); await show(); }
    };
    if (tab === 'overview') return overview(body, d, t);
    try { (await LOAD[tab]()).render(body, d, t); }
    catch (ex) { body.innerHTML = '<p class="em-err">' + esc(ex.message) + '</p>'; }
  }

  await load();
  await show();
}
