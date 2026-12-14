(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "bookings",
    label: "Bookings",
    title: "Bookings and refund requests",
    async render() {
      const list = await A.api("/bookings");
      if (!list.length) return `<div class="card">No bookings yet.</div>`;
      return `<div class="card"><table><tr><th>Booking</th><th>Event</th><th>Tickets</th><th>Amount</th><th>Status</th><th>Refund</th><th></th></tr>
        ${list.map(b => `<tr><td><b>${A.esc(b.ref)}</b><small>${A.esc(b.buyer)}</small></td><td>${A.esc(b.event)}</td><td>${b.tickets}</td>
        <td>${A.money(b.amount)}</td><td>${A.esc(b.status)}</td><td>${A.esc(b.refund)}</td>
        <td><button class="btn" data-act="refundRequest" data-id="${b.id}" ${A.can("refunds.request") && b.refund === "None" && b.status === "Confirmed" ? "" : "disabled"}>Request refund</button><button class="btn" data-act="refundDecide" data-id="${b.id}" data-approve="1" ${A.can("refunds.approve") && b.refund === "Requested" ? "" : "disabled"}>Approve refund</button><button class="btn" data-act="refundDecide" data-id="${b.id}" data-approve="0" ${A.can("refunds.approve") && b.refund === "Requested" ? "" : "disabled"}>Reject</button></td></tr>`).join("")}
        </table></div>`;
    },
    actions: {
      async refundRequest(el) {
        await A.api(`/bookings/${el.dataset.id}/refund`, {});
        return "Refund requested.";
      },
      async refundDecide(el) {
        const approve = el.dataset.approve === "1";
        await A.api(`/bookings/${el.dataset.id}/refund-decision`, { approve });
        return approve ? "Refund approved." : "Refund rejected.";
      },
    },
  });
})();
