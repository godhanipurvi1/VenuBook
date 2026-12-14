(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "dashboard",
    label: "Dashboard",
    title: "Dashboard",
    async render() {
      const s = await A.api("/dashboard");
      const act = (await A.api("/activity")).slice(0, 5);
      const tiles = [
        [s.totalBookings, "Total bookings"], [s.confirmedBookings, "Confirmed bookings"],
        [s.ticketsIssued, "Tickets issued"], [s.checkins, "Check-ins recorded"],
        [s.applicationsAwaiting, "Applications awaiting review"], [s.refundsAwaiting, "Refunds awaiting approval"],
        [s.events, "Events in catalogue"], [s.faqDraft, "FAQ items in draft"],
      ];
      return `<div class="grid">${tiles.map(([n, l]) => `<div class="card"><div class="n">${n}</div><div class="l">${l}</div></div>`).join("")}</div>
        <div class="card"><h3>Your recent activity</h3>${A.activityTable(act)}</div>
        <p class="note">Customer, support and notification counts are not shown because the public site does not store them yet.</p>`;
    },
  });
})();
