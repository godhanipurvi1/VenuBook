(function () {
  const A = window.OpsAdmin;
  A.register({
    key: "activity",
    label: "My activity",
    title: "My activity",
    async render() {
      return `<div class="card">${A.activityTable(await A.api("/activity"))}</div>`;
    },
  });
})();
