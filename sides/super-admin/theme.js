const CSS = `
.sa-root{--ink:#1B1733;--paper:#F4F1EA;--card:#FFFDF8;--coral:#FF5A3C;--teal:#0F766E;--muted:#6B6880;--line:#E6DFD0;--bad:#D92D20;--side:#1B1733;background:var(--paper);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh}
.sa-root *{box-sizing:border-box}
.sa-root h1{font-size:1.6rem;margin:0 0 16px}
.sa-root h2{font-size:1.05rem;margin:0 0 12px}
.sa-root a{color:var(--teal)}
.sa-root button,.sa-root input,.sa-root select{font:inherit}
.sa-root input,.sa-root select{padding:9px 11px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--ink);width:100%}
.sa-root input[type=checkbox]{width:auto}
.sa-root label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:.9rem}
.sa-root .btn{background:var(--coral);color:#fff;border:0;border-radius:999px;padding:9px 16px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
.sa-root .btn.ghost{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.sa-root .btn.sm{padding:5px 11px;font-size:.85rem}
.sa-root .btn.teal{background:var(--teal)}
.sa-root .panel{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin-bottom:18px}
.sa-root .layout{display:grid;grid-template-columns:240px 1fr;min-height:100vh}
.sa-root aside{background:var(--side);color:#F3EFE6;padding:22px 16px;display:flex;flex-direction:column;gap:18px}
.sa-root .brand{font:800 1.4rem Georgia,serif}
.sa-root .brand small{display:block;font:600 .75rem system-ui;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
.sa-root aside nav{display:flex;flex-direction:column;gap:2px}
.sa-root aside nav a{color:#CFCBE0;text-decoration:none;padding:9px 12px;border-radius:10px;font-weight:600;font-size:.92rem;cursor:pointer}
.sa-root aside nav a.on,.sa-root aside nav a:hover{background:rgba(255,255,255,.1);color:#fff}
.sa-root aside .foot{margin-top:auto;display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.sa-root aside .foot a{color:#CFCBE0;font-size:.9rem;text-decoration:none}
.sa-root main{padding:28px 32px;min-width:0}
.sa-root table{width:100%;border-collapse:collapse;font-size:.92rem}
.sa-root th,.sa-root td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:middle}
.sa-root th{color:var(--muted);font-size:.8rem;text-transform:uppercase;letter-spacing:.04em}
.sa-root .tw{overflow-x:auto}
.sa-root .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:18px}
.sa-root .stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}
.sa-root .stat b{display:block;font-size:1.5rem}
.sa-root .stat span{color:var(--muted);font-size:.85rem}
.sa-root .two{display:grid;grid-template-columns:1.2fr 1fr;gap:18px}
.sa-root .bar{display:grid;grid-template-columns:1fr 1fr 80px;gap:10px;align-items:center;margin:8px 0;font-size:.9rem}
.sa-root .bar b{text-align:right}
.sa-root .pill{font-size:.78rem;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(15,118,110,.12);color:var(--teal);white-space:nowrap}
.sa-root .pill.warn{background:rgba(255,90,60,.14);color:#C2410C}
.sa-root .pill.bad{background:rgba(217,45,32,.12);color:var(--bad)}
.sa-root .pill.grey{background:#ECE8DF;color:var(--muted)}
.sa-root .form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;align-items:end;margin-top:14px}
.sa-root .muted{color:var(--muted)}
.sa-root .err{color:var(--bad);font-weight:600;min-height:1.2em;margin:0;font-size:.9rem}
.sa-root .ok{color:var(--teal);font-weight:600;min-height:1.2em;margin:0;font-size:.9rem}
.sa-root .note{font-size:.85rem;color:var(--muted);margin:12px 0 0}
.sa-root aside .foot .btn{color:#F3EFE6;border-color:rgba(255,255,255,.25)}
@media(max-width:860px){
  .sa-root .layout{grid-template-columns:1fr}
  .sa-root aside{flex-direction:row;flex-wrap:wrap;align-items:center}
  .sa-root aside nav{flex-direction:row;flex-wrap:wrap}
  .sa-root aside .foot{margin:0}
  .sa-root main{padding:20px 16px}
  .sa-root .two{grid-template-columns:1fr}
}
`;

export function applyTheme() {
  if (document.getElementById('sa-theme')) return;
  const style = document.createElement('style');
  style.id = 'sa-theme';
  style.textContent = CSS;
  document.head.appendChild(style);
}
