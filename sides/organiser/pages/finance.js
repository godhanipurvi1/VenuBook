import { api, esc, inr } from '../api.js';

const when = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export async function render(box, ctx) {
  async function load() {
    const f = await api('GET', '/api/organiser/finance');
    const s = f.summary;
    const cards = [
      ['Gross booking value', s.gross], ['Platform commission (' + f.commissionPct + '%)', s.commission],
      ['Refunds completed', s.refundsCompleted], ['Net earnings', s.netEarnings],
      ['Requested or paid out', s.requestedOrPaid], ['Available balance', s.availableBalance]
    ];
    const hist = f.payouts.map((p) =>
      '<tr><td>' + esc(when(p.requestedAt)) + '</td><td>' + esc(inr(p.amount)) + '</td><td>' + esc(p.bank) + ' ending ' + esc(p.last4) +
      '</td><td>' + esc(p.status) + '</td><td>' + esc(p.note || '') + '</td></tr>').join('');
    const acct = f.account;

    box.innerHTML =
      '<div class="og-cards">' + cards.map(([l, v]) => '<div class="og-card"><b>' + esc(inr(v)) + '</b><span>' + esc(l) + '</span></div>').join('') + '</div>' +

      '<div class="og-panel og-form"><h2>Payout account</h2>' +
      (acct ? '<p>' + esc(acct.holder) + ' \u00b7 ' + esc(acct.bank) + ' \u00b7 ending ' + esc(acct.last4) + '</p>'
            : '<p class="og-muted">No payout account yet. Add one to request payouts.</p>') +
      '<form data-f="account"><label>Account holder name</label><input name="holder" autocomplete="off">' +
      '<label>Bank name</label><input name="bank" autocomplete="off">' +
      '<label>Account number</label><input name="accountNumber" inputmode="numeric" autocomplete="off" placeholder="Enter full number once">' +
      '<p class="og-err" hidden></p><button class="og-btn primary" type="submit">' + (acct ? 'Replace account' : 'Save account') + '</button>' +
      '<p class="og-sub">Only the last four digits are stored and shown.</p></form></div>' +

      '<div class="og-panel og-form"><h2>Request a payout</h2>' +
      (acct
        ? '<form data-f="payout"><label>Amount (\u20b9)</label><input name="amount" type="number" min="' + f.minPayout + '" step="1">' +
          '<p class="og-err" hidden></p><button class="og-btn primary" type="submit">Request payout</button>' +
          '<p class="og-sub">Minimum ' + esc(inr(f.minPayout)) + '. The platform reviews each payout before paying it out.</p></form>'
        : '<p>Add a payout account above first.</p>') + '</div>' +

      '<div class="og-panel"><h2>Payout history</h2>' +
      (hist ? '<table><thead><tr><th>REQUESTED</th><th>AMOUNT</th><th>ACCOUNT</th><th>STATUS</th><th>NOTE</th></tr></thead><tbody>' + hist + '</tbody></table>'
            : '<p class="og-muted">No payout requests yet.</p>') + '</div>' +
      '<p class="og-sub">Figures come from confirmed bookings. Gateway fees and taxes are not separated yet.</p>';

    box.querySelectorAll('form').forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const err = form.querySelector('.og-err');
        err.hidden = true;
        try {
          if (form.dataset.f === 'account') {
            await api('PUT', '/api/organiser/payout-account', {
              holder: form.holder.value, bank: form.bank.value, accountNumber: form.accountNumber.value });
            form.accountNumber.value = '';
            ctx.toast('Payout account saved. Only the last four digits are kept.');
          } else {
            await api('POST', '/api/organiser/payouts', { amount: Number(form.amount.value) });
            ctx.toast('Payout requested. The platform will review it.');
          }
          await load();
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
      };
    });
  }
  await load();
}
