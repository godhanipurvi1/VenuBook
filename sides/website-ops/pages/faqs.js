(function () {
  const A = window.OpsAdmin;

  // Reads the questions currently typed into the page, so unsaved edits are kept.
  const collect = () => [...document.querySelectorAll("#ops-main .faq")].map(c => ({
    q: c.querySelector("[name=q]").value,
    a: c.querySelector("[name=a]").value,
  }));
  const saveDraft = items => A.api("/faq/draft", { items }, "PUT");

  A.register({
    key: "faq",
    label: "FAQ content",
    title: "FAQ content",
    async render() {
      const draft = await A.api("/faq/draft");
      const edit = A.can("cms.edit");
      return `<div class="card"><p style="margin:0">Draft and publish the questions shown on the public FAQ page. Draft: ${draft.length} items.</p></div>
        ${draft.map((f, i) => `<div class="card faq"><div class="field"><label>Question</label><input name="q" value="${A.esc(f.q)}"></div>
        <div class="field"><label>Answer</label><textarea name="a">${A.esc(f.a)}</textarea></div>
        <button class="btn" data-act="faqRemove" data-id="${i}" ${edit ? "" : "disabled"}>Remove</button></div>`).join("")}
        <div class="row"><button class="btn pri" data-act="faqSave" ${edit ? "" : "disabled"}>Save draft</button><button class="btn" data-act="faqPublish" ${A.can("cms.publish") ? "" : "disabled"}>Publish to website</button></div>
        <p class="note">Publishing needs permission from the Super Admin. Your drafts stay private until then.</p>
        <div class="card" style="margin-top:18px"><h3>Add a question</h3>
        <div class="field"><label>Question</label><input id="ops-new-q"></div>
        <div class="field"><label>Answer</label><textarea id="ops-new-a"></textarea></div>
        <button class="btn pri" data-act="faqAdd" ${edit ? "" : "disabled"}>Add to draft</button></div>`;
    },
    actions: {
      async faqRemove(el) {
        const items = collect();
        items.splice(Number(el.dataset.id), 1);
        await saveDraft(items);
        return "Question removed from draft.";
      },
      async faqAdd() {
        const q = document.getElementById("ops-new-q").value.trim();
        const a = document.getElementById("ops-new-a").value.trim();
        if (!q || !a) throw new Error("Add both a question and an answer.");
        await saveDraft([...collect(), { q, a }]);
        return "Added to draft.";
      },
      async faqSave() {
        await saveDraft(collect());
        return "Draft saved.";
      },
      async faqPublish() {
        await saveDraft(collect());
        await A.api("/faq/publish", {});
        return "Published to website.";
      },
    },
  });
})();
