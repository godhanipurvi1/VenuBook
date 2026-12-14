import { h, page, split, card, empty, note } from '../ui.js';

export function render(section) {
  section.replaceChildren(
    ...page('Payments and invoices', 'Payments and invoices'),
    split(
      card('Invoices', empty('No invoices yet. Invoices appear here once they are issued.')),
      card('Payment records', empty('No payments recorded yet.'))),
    note('Online payment needs a payment gateway, which is not connected yet, so no payment can be recorded here.'));
}
