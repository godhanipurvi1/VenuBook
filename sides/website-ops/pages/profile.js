(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "profile",
    label: "Profile",
    title: "Profile and permissions",
    async render() {
      const me = A.me;
      return `<div class="two"><div class="card"><h3>Your account</h3>
        <div class="kv"><div>Name</div><div>${A.esc(me.name)}</div><div>Email</div><div>${A.esc(me.email)}</div><div>Role</div><div>${A.esc(me.role)}</div></div>
        <p class="note">Password changes and two-factor setup are handled in the live system.</p></div>
        <div class="card"><h3>Your permissions</h3>${me.permissions.map(p => `<div class="perm"><span>${A.esc(p.name)}</span><span class="badge ${p.granted ? "ok" : "no"}">${p.granted ? "Granted" : "Not granted"}</span></div>`).join("")}
        <p class="note">Only the Super Admin can change these.</p></div></div>`;
    },
  });
})();
