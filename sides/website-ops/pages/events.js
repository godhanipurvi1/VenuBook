(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "events",
    label: "Events",
    title: "Events",
    async render() {
      const list = await A.api("/events");
      return `<div class="card"><table><tr><th>Event</th><th>Date</th><th>Price</th><th>Tickets sold</th><th>Status</th></tr>
        ${list.map(e => `<tr><td><b>${A.esc(e.title)}</b><small>${A.esc(e.meta)}</small></td><td>${A.fmtDate(e.date)}</td>
        <td>${e.price ? A.money(e.price) : "Free"}</td><td>${e.sold} of ${e.seats}</td>
        <td><span class="badge ok">${A.esc(e.status)}</span></td></tr>`).join("")}
        </table><p class="note">Event approval, publishing and cancellation belong to the Super Admin in this build.</p></div>`;
    },
  });
})();
