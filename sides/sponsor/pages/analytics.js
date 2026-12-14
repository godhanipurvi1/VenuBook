import { h, page, card } from '../ui.js';

export function render(section) {
  section.replaceChildren(
    ...page('Analytics', 'Analytics'),
    card('Campaign results', h('p', {}, 'No tracking is connected yet, so impressions, clicks, scans and leads are not recorded. Figures will appear here once live tracking records them.')),
    card('Leads', h('p', {}, "Leads are captured only with the attendee's consent. No lead capture is connected yet, so none are recorded.")));
}
