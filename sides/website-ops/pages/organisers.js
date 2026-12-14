(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "organisers",
    label: "Organiser review",
    title: "Organiser review",
    async render() {
      const list = await A.api("/organisers");
      if (!list.length) return `<div class="card">No applications yet. Submissions from the Host with Foyer form appear here.</div>`;
      return `<div class="card"><table><tr><th>Organiser</th><th>Event type</th><th>Submitted</th><th>Status</th><th></th></tr>
        ${list.map(o => `<tr><td><b>${A.esc(o.org)}</b><small>${A.esc(o.contactName)} \u00B7 ${A.esc(o.email)}</small></td>
        <td>${A.esc(o.orgType)}</td><td>${A.fmtTime(o.createdAt)}</td><td>${A.esc(o.status)}</td>
        <td><button class="btn" data-act="orgStatus" data-id="${o.id}" data-status="Reviewed" ${A.can("organizers.review") ? "" : "disabled"}>Mark reviewed</button><button class="btn" data-act="orgStatus" data-id="${o.id}" data-status="Approved" ${A.can("organizers.approve") ? "" : "disabled"}>Approve</button><button class="btn" data-act="orgStatus" data-id="${o.id}" data-status="Rejected" ${A.can("organizers.approve") ? "" : "disabled"}>Reject</button></td></tr>`).join("")}
        </table><p class="note">Approving needs permission from the Super Admin.</p></div>`;
    },
    actions: {
      async orgStatus(el) {
        await A.api(`/organisers/${el.dataset.id}/status`, { status: el.dataset.status });
        return "Application updated.";
      },
    },
  });
})();
