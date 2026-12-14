import { esc } from '../api.js';
export { esc };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fdate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : (d || '-');
}

export function when(ms) {
  const d = new Date(ms), p = (n) => String(n).padStart(2, '0');
  return fdate(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())) + ', ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

const KIND = { 'Overdue': 'bad', 'Reported': 'bad', 'In progress': 'warn', 'Not started': 'mute' };
export const pill = (text) => '<span class="em-pill' + (KIND[text] ? ' ' + KIND[text] : '') + '">' + esc(text) + '</span>';
export const options = (list, sel) => list.map((o) => '<option' + (o === sel ? ' selected' : '') + '>' + esc(o) + '</option>').join('');

export function wire(form, action, after) {
  const err = form.querySelector('.em-err');
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.hidden = true;
    try {
      const data = {};
      new FormData(form).forEach((v, k) => { data[k] = v; });
      if ((await action(data)) !== false) await after();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
}

export function bind(body, selector, t, fn) {
  body.querySelectorAll(selector).forEach((b) => {
    b.onclick = async () => {
      try { await fn(b); await t.reload(); } catch (ex) { t.toast(ex.message); }
    };
  });
}

const CSS = `
.em-back{margin-bottom:16px;font-size:16px}
.em-banner{display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;background:#fff;border:1px solid #e6e6ef;border-radius:14px;padding:20px 24px;margin-bottom:16px}
.em-banner b{font-size:20px}
.em-banner span{color:#5b5b73}
.em-tabs{display:flex;flex-wrap:wrap;gap:4px;border-bottom:1px solid #e6e6ef;margin-bottom:20px}
.em-tab{border:0;background:none;padding:12px 16px;font:inherit;font-weight:600;color:#5b5b73;cursor:pointer;border-bottom:3px solid transparent}
.em-tab.on{color:#4b36c4;border-bottom-color:#4b36c4}
.em-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;align-items:start}
.em-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;align-items:end}
.em-grid .em-err{grid-column:1/-1;margin:0}
.em-grid label,.em-stack label{display:block;font-weight:600}
.em-grid input,.em-grid select,.em-stack input,.em-stack select,.em-stack textarea{display:block;width:100%;margin-top:6px;padding:12px 14px;border:1px solid #d4d4e2;border-radius:10px;font:inherit;background:#fff}
.em-stack label{margin-bottom:14px}
.em-note{color:#6b6b82;font-size:14px;margin:12px 0 0}
.em-pill.bad{background:#fde4e1;color:#b3261e}
.em-pill.warn{background:#fff0cf;color:#7a5200}
.em-pill.mute{background:#e8e8f0;color:#44445a}
.em-btn.sm{padding:6px 12px;font-size:14px}
.em-btn[disabled]{opacity:.5;cursor:not-allowed}
.em-row-actions{white-space:nowrap;text-align:right}
.em-row-actions .em-btn{margin-left:6px}
`;
export function ensureStyles() {
  if (document.getElementById('em-ws-css')) return;
  const s = document.createElement('style');
  s.id = 'em-ws-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}
