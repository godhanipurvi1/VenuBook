const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const when = t => new Date(t).toLocaleString('en-IN', {day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'});
const fdate = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
const TODAY = new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const save = (k, v) => { try { localStorage.setItem('foyer:' + k, JSON.stringify(v)); } catch (_) {} };
const load = (k, d) => { try { const v = localStorage.getItem('foyer:' + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
const clone = v => JSON.parse(JSON.stringify(v));
const TAX = 0.18;
// Profile fields: [input type, max length]
const PROFILE_FIELD = {name: ['text', 120], category: ['text', 80], website: ['url', 200], email: ['email', 120], phone: ['tel', 40], city: ['text', 80]};

const SPONSOR = {email: 'sponsor@foyer.test'};
const EVENTS = [
  {id:1, title:'Monsoon Jazz Nights', date:'2027-01-14', city:'Ahmedabad', type:'Physical', organiser:'Foyer Demo Events', audience:'About 1,500 (estimate)'},
  {id:2, title:'Startup Pitch Arena', date:'2027-01-22', city:'Gandhinagar', type:'Physical', organiser:'Foyer Demo Events', audience:'About 200 (estimate)'},
  {id:3, title:'Garba Fusion Night', date:'2027-02-05', city:'Ahmedabad', type:'Physical', organiser:'Foyer Demo Events', audience:'About 800 (estimate)'}
];
// Packages are demo data. Organisers will create and price them in the live system.
const PACKAGES = [
  {id:'P1', eventId:1, name:'Title Sponsor', price:150000, slots:1, deadline:'2026-12-31', benefits:['Logo on event website', 'Stage acknowledgement', 'Booth space', 'Complimentary tickets: 20']},
  {id:'P2', eventId:1, name:'Gold Sponsor', price:60000, slots:2, deadline:'2026-12-31', benefits:['Logo on event banner', 'Social media promotion', 'Complimentary tickets: 10']},
  {id:'P3', eventId:2, name:'Presenting Sponsor', price:80000, slots:1, deadline:'2027-01-05', benefits:['Logo on pitch stage', 'Newsletter mention', 'Booth space']},
  {id:'P4', eventId:3, name:'Bronze Sponsor', price:20000, slots:4, deadline:'2027-01-15', benefits:['Logo on event website', 'Complimentary tickets: 4']},
  {id:'P5', eventId:3, name:'Community Partner', price:0, slots:2, deadline:'2027-01-15', benefits:['Name on event website', 'Post-event report mention']}
];
const SEED_APPS = [
  {id:'APP1', eventId:3, pkgId:'P4', status:'Approved', budget:20000, objectives:'Reach families in the Old City.', message:'Happy to supply stall signage.', at:Date.now() - 20 * 864e5,
    timeline:[{t:Date.now() - 20 * 864e5, label:'Submitted'}, {t:Date.now() - 12 * 864e5, label:'Approved by organiser (demo record)'}]}
];
const SEED_SPONSORSHIPS = [
  {id:'SP1', appId:'APP1', eventId:3, pkgId:'P4', amount:20000, status:'Active', benefits:[
    {id:'B1', name:'Logo on event website', status:'Pending', dueDate:'2027-01-20', note:''},
    {id:'B2', name:'Complimentary tickets: 4', status:'Pending', dueDate:'2027-02-01', note:''},
    {id:'B3', name:'Post-event report', status:'Pending', dueDate:'2027-02-20', note:''}]}
];
const SEED_INVOICES = [
  {id:'INV1', sponsorshipId:'SP1', amount:20000, due:'2027-01-10', status:'Due', ref:''}
];
const SEED_MESSAGES = [
  {id:'M1', from:'organiser', subject:'Welcome to the Sponsor Portal', body:'Browse the packages for Garba Fusion Night. Reply here if you need a custom package.', at:Date.now() - 864e5, read:false}
];

let session = load('sp2_session', null);
let pending = null; // open in-page confirmation, used in place of confirm() and prompt()
let company = {}, apps = [], sponsorships = [], invoices = [], assets = [], campaigns = [], messages = [], tickets = [];
function refresh() {
  company = Object.assign({name:'', category:'', website:'', email:'', phone:'', city:'', description:'', docs:[]}, load('sp2_company', {}));
  apps = load('sp2_apps', null); if (!apps) { apps = clone(SEED_APPS); save('sp2_apps', apps); }
  sponsorships = load('sp2_sponsorships', null); if (!sponsorships) { sponsorships = clone(SEED_SPONSORSHIPS); save('sp2_sponsorships', sponsorships); }
  invoices = load('sp2_invoices', null); if (!invoices) { invoices = clone(SEED_INVOICES); save('sp2_invoices', invoices); }
  messages = load('sp2_messages', null); if (!messages) { messages = clone(SEED_MESSAGES); save('sp2_messages', messages); }
  assets = load('sp2_assets', []);
  campaigns = load('sp2_campaigns', []);
  tickets = load('sp2_tickets', []);
}
const eventById = id => EVENTS.find(e => e.id == id);
const pkgById = id => PACKAGES.find(p => p.id === id);
const invTotal = i => Math.round(i.amount * (1 + TAX));
const log = (action, target) => {
  const a = load('audit', []);
  a.unshift({at: Date.now(), by: SPONSOR.email, role: 'Sponsor', action, target});
  save('audit', a.slice(0, 500));
};
const isSignedOff = s => ['Withdrawn', 'Rejected', 'Expired'].includes(s);
const slotsLeft = pkg => pkg.slots - apps.filter(a => a.pkgId === pkg.id && a.status === 'Approved').length;
const pill = s => {
  const c = /^Not /.test(s) ? '' : /Approved|Active|Paid|Delivered|Published|Completed/.test(s) ? 'good'
    : /Rejected|Withdrawn|Disputed|Overdue|Cancelled/.test(s) ? 'bad'
    : /Submitted|Review|Due|Pending|Draft|Revision/i.test(s) ? 'warn' : 'info';
  return `<span class="pill ${c}">${esc(s)}</span>`;
};
const toast = m => {
  const t = $('#toast'); t.textContent = m; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
};
const download = (name, text, type) => {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const csv = rows => rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');

function loginView() {
  return `<div class="login"><div class="panel">
    <h1>Sponsor sign in</h1>
    <p class="muted">Practice mode: no email, password or verification code needed.</p>
    <button class="btn" data-act="signin">Sign in</button>
    <p class="note">Demo only. Data is stored in this browser and is not sent to a server.</p>
  </div></div>`;
}

const NAV = [['dashboard','Dashboard'], ['opportunities','Opportunities'], ['applications','Applications'], ['sponsorships','Sponsorships'],
  ['payments','Payments and invoices'], ['assets','Brand assets'], ['campaigns','Campaigns'], ['analytics','Analytics'],
  ['messages','Messages'], ['reports','Reports'], ['support','Support'], ['profile','Company profile']];
function shell(key, title, body) {
  const unread = messages.filter(m => !m.read).length;
  const links = NAV.map(([k, l]) => `<a href="#/${k}" class="${k === key ? 'on' : ''}">${l}${k === 'messages' && unread ? ` (${unread})` : ''}</a>`).join('');
  return `<div class="layout">
    <aside><div class="brand">Foyer<small>Sponsor</small></div>
      <nav>${links}</nav>
      <button class="btn ghost sm" data-act="logout">Log out</button></aside>
    <main><div class="crumb">Sponsor / ${esc(title)}</div><h1>${esc(title)}</h1>${body}</main>
  </div>`;
}

function pDash() {
  const open = apps.filter(a => ['Submitted', 'Under review'].includes(a.status)).length;
  const active = sponsorships.filter(s => s.status === 'Active');
  const invested = sponsorships.reduce((s, x) => s + x.amount, 0);
  const due = invoices.filter(i => i.status === 'Due');
  const card = (href, v, l) => `<a class="stat" href="#/${href}"><b>${v}</b><span>${l}</span></a>`;
  const notMeasured = 'Not tracked yet';
  return `
  <div class="stats">
    ${card('applications', apps.length, 'Total applications')}
    ${card('applications', open, 'Awaiting review')}
    ${card('applications', apps.filter(a => a.status === 'Approved').length, 'Approved')}
    ${card('applications', apps.filter(a => a.status === 'Rejected').length, 'Rejected')}
    ${card('sponsorships', active.length, 'Active sponsorships')}
    ${card('sponsorships', inr(invested), 'Total investment')}
    ${card('payments', inr(due.reduce((s, i) => s + invTotal(i), 0)), 'Outstanding invoices')}
    ${card('campaigns', campaigns.filter(c => ['Approved', 'Active', 'Scheduled'].includes(c.status)).length, 'Live campaigns')}
  </div>
  <div class="stats">
    <div class="stat"><b>${notMeasured}</b><span>Impressions</span></div>
    <div class="stat"><b>${notMeasured}</b><span>Clicks</span></div>
    <div class="stat"><b>${notMeasured}</b><span>QR scans</span></div>
    <div class="stat"><b>${notMeasured}</b><span>Leads</span></div>
  </div>
  ${due.map(i => `<div class="alert">Invoice ${esc(i.id)} for ${inr(invTotal(i))} is due ${fdate(i.due)}. <a href="#/payments">View</a></div>`).join('')}
  <div class="two">
    <div class="panel"><h2>Recent applications</h2>
      ${apps.slice(0, 4).map(a => `<div class="item"><a href="#/applications/${a.id}">${esc(pkgById(a.pkgId).name)}</a> · ${esc(eventById(a.eventId).title)} ${pill(a.status)}</div>`).join('') || '<p class="muted">No applications yet. <a href="#/opportunities">Browse opportunities</a>.</p>'}
    </div>
    <div class="panel"><h2>Messages</h2>
      ${messages.slice(0, 3).map(m => `<p style="margin:0 0 8px">${m.read ? '' : pill('New') + ' '}<b>${esc(m.subject)}</b></p>`).join('') || '<p class="muted">No messages.</p>'}
    </div>
  </div>
  <p class="note">Impressions, clicks, QR scans and leads need campaign tracking, which this prototype does not include.</p>`;
}

function pProfile() {
  const fields = [['name','Company name'], ['category','Business category'], ['website','Website'], ['email','Company email'], ['phone','Phone'], ['city','City']];
  const docs = ['GST registration', 'Company registration', 'Company brochure'];
  return `<div class="two">
    <div class="panel"><h2>Company profile</h2>
      <form data-form="profile" class="stack" novalidate>
        ${fields.map(([k, l]) => `<label>${l}<input name="${k}" type="${PROFILE_FIELD[k][0]}" maxlength="${PROFILE_FIELD[k][1]}" value="${esc(company[k])}"></label>`).join('')}
        <label>Description<textarea name="description" rows="4">${esc(company.description)}</textarea></label>
        <div><button class="btn sm">Save profile</button></div>
      </form>
    </div>
    <div class="panel"><h2>Verification</h2>
      <p>Status: ${pill(company.docs && company.docs.length ? 'Pending review' : 'Not submitted')}</p>
      <form data-form="docs" class="stack" novalidate>
      ${docs.map(d => `<label style="flex-direction:row;align-items:center;gap:8px;font-weight:600"><input type="checkbox" name="docs" value="${esc(d)}" ${company.docs && company.docs.includes(d) ? 'checked' : ''} style="width:auto">${esc(d)}</label>`).join('')}
      <div><button class="btn sm">Submit selected for verification</button></div>
      </form>
      <p class="note">Documents are recorded by name here. A platform Admin reviews them in the live system.</p>
      <div class="row"><button class="btn ghost sm" data-act="logout">Log out</button></div>
    </div></div>`;
}

function pOpps() {
  return `<div class="panel tw"><table><thead><tr><th>Event</th><th>Date</th><th>Audience</th><th>Packages open</th><th></th></tr></thead><tbody>
    ${EVENTS.map(e => `<tr><td><b>${esc(e.title)}</b><div class="muted">${esc(e.city)} · ${esc(e.type)}</div></td>
      <td>${fdate(e.date)}</td><td>${esc(e.audience)}</td>
      <td>${PACKAGES.filter(p => p.eventId === e.id).map(p => `${esc(p.name)} (${Math.max(0, slotsLeft(p))} left)`).join('<br>')}</td>
      <td><a class="btn sm" href="#/opportunities/${e.id}">View packages</a></td></tr>`).join('')}
    </tbody></table></div>
    <p class="note">Audience figures are estimates from the organiser, not measured results. Slots left count only applications made in this browser.</p>`;
}

function pOpp(id) {
  const e = eventById(id);
  if (!e) return '<div class="panel"><p>Opportunity not found.</p></div>';
  const pkgs = PACKAGES.filter(p => p.eventId === e.id);
  return `<p><a href="#/opportunities">← Opportunities</a></p>
  <div class="two"><div class="panel"><h2>${esc(e.title)}</h2>
    <dl class="facts"><dt>Date</dt><dd>${fdate(e.date)}</dd><dt>City</dt><dd>${esc(e.city)}</dd><dt>Organiser</dt><dd>${esc(e.organiser)}</dd><dt>Audience</dt><dd>${esc(e.audience)}</dd></dl>
  </div>
  <div class="panel"><h2>Packages</h2>
    ${pkgs.map(p => `<div class="item"><b>${esc(p.name)}</b> · ${p.price ? inr(p.price) + ' + GST' : 'No fee'} · ${Math.max(0, slotsLeft(p))} of ${p.slots} left
      <div class="muted">${p.benefits.map(esc).join(' · ')}</div><div class="muted">Apply by ${fdate(p.deadline)}</div></div>`).join('')}
  </div></div>
  <div class="panel"><h2>Apply for sponsorship</h2>
    <form data-form="apply" data-ev="${e.id}" class="form-grid" novalidate>
      <label>Package<select name="pkg">${pkgs.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <label>Budget (₹)<input name="budget" type="number" min="0"></label>
      <label class="full">Business objectives<textarea name="objectives" rows="2"></textarea></label>
      <label class="full">Message to the organiser<textarea name="message" rows="2"></textarea></label>
      <label style="flex-direction:row;align-items:center;gap:8px" class="full"><input name="terms" type="checkbox" style="width:auto"> I accept the package terms and cancellation policy</label>
      <div class="full"><button class="btn">Submit application</button></div>
    </form>
    <p class="note">The organiser reviews each application. Decisions appear in Applications.</p>
  </div>`;
}

function pApps(id) {
  if (id) {
    const a = apps.find(x => x.id === id);
    if (!a) return '<div class="panel"><p>Application not found.</p></div>';
    const p = pkgById(a.pkgId), e = eventById(a.eventId);
    return `<p><a href="#/applications">← Applications</a></p>
    <div class="two"><div class="panel"><h2>${esc(p.name)} · ${esc(e.title)}</h2>
      <dl class="facts"><dt>Status</dt><dd>${pill(a.status)}</dd><dt>Budget</dt><dd>${a.budget ? inr(a.budget) : 'Not given'}</dd>
      <dt>Objectives</dt><dd>${esc(a.objectives || 'None given')}</dd><dt>Message</dt><dd>${esc(a.message || 'None')}</dd></dl>
      ${['Submitted', 'Under review'].includes(a.status) ? (pending && pending.type === 'withdraw' && pending.id === a.id
        ? `<div class="row"><span>Withdraw this application? You cannot undo this.</span> <button class="btn sm" data-act="withdrawConfirm" data-id="${a.id}">Yes, withdraw</button> <button class="btn ghost sm" data-act="cancelPending">Keep it</button></div>`
        : `<div class="row"><button class="btn ghost sm" data-act="withdraw" data-id="${a.id}">Withdraw application</button></div>`) : ''}
    </div>
    <div class="panel"><h2>Status timeline</h2>
      ${a.timeline.map(t => `<div class="item">${esc(t.label)} <span class="muted">${when(t.t)}</span></div>`).join('')}
    </div></div>`;
  }
  return `<div class="panel tw">${apps.length ? `<table><thead><tr><th>Package</th><th>Event</th><th>Submitted</th><th>Status</th></tr></thead><tbody>
    ${apps.map(a => `<tr><td><a href="#/applications/${a.id}"><b>${esc(pkgById(a.pkgId).name)}</b></a></td><td>${esc(eventById(a.eventId).title)}</td>
      <td>${when(a.at)}</td><td>${pill(a.status)}</td></tr>`).join('')}</tbody></table>`
    : '<p class="muted">No applications yet. <a href="#/opportunities">Browse opportunities</a>.</p>'}</div>`;
}

function pSponsorships(id) {
  if (id) {
    const s = sponsorships.find(x => x.id === id);
    if (!s) return '<div class="panel"><p>Sponsorship not found.</p></div>';
    const p = pkgById(s.pkgId), e = eventById(s.eventId);
    return `<p><a href="#/sponsorships">← Sponsorships</a></p>
    <div class="two"><div class="panel"><h2>${esc(p.name)} · ${esc(e.title)}</h2>
      <dl class="facts"><dt>Status</dt><dd>${pill(s.status)}</dd><dt>Amount</dt><dd>${inr(s.amount)} + GST</dd><dt>Event date</dt><dd>${fdate(e.date)}</dd></dl>
      <h2 style="margin-top:18px">Agreement</h2>
      <p class="muted" style="margin:0">Agreement signing runs through the configured signing service. It is not connected in this prototype.</p>
    </div>
    <div class="panel"><h2>Benefit delivery</h2>
      ${s.benefits.map(b => `<div class="item"><b>${esc(b.name)}</b> ${pill(b.status)}
        <div class="muted">Due ${fdate(b.dueDate)}${b.note ? ' · ' + esc(b.note) : ''}</div>
        ${b.status !== 'Disputed' && b.status !== 'Delivered' ? `${pending && pending.type === 'dispute' && pending.sp === s.id && pending.b === b.id ? `<form data-form="dispute" data-sp="${s.id}" data-b="${b.id}" class="stack"><label>What is missing or wrong?<textarea name="note" rows="2" maxlength="500"></textarea></label><div class="row"><button class="btn sm">Send report</button><button type="button" class="btn ghost sm" data-act="cancelPending">Cancel</button></div></form>` : `<button class="btn sm ghost" data-act="dispute" data-sp="${s.id}" data-b="${b.id}">Report missing or wrong</button>`}` : ''}</div>`).join('')}
      <p class="note">The organiser marks benefits delivered. You can report a problem here.</p>
    </div></div>`;
  }
  return `<div class="panel tw">${sponsorships.length ? `<table><thead><tr><th>Package</th><th>Event</th><th>Amount</th><th>Status</th></tr></thead><tbody>
    ${sponsorships.map(s => `<tr><td><a href="#/sponsorships/${s.id}"><b>${esc(pkgById(s.pkgId).name)}</b></a></td><td>${esc(eventById(s.eventId).title)}</td><td>${inr(s.amount)}</td><td>${pill(s.status)}</td></tr>`).join('')}</tbody></table>`
    : '<p class="muted">No sponsorships yet. Sponsorships start when an organiser approves your application.</p>'}</div>`;
}

function pPayments() {
  return `<div class="two">
    <div class="panel"><h2>Invoices</h2>
      ${invoices.map(i => `<div class="item"><b>${esc(i.id)}</b> ${pill(i.status)}
        <div class="muted">${inr(invTotal(i))} including ${Math.round(TAX * 100)}% GST · due ${fdate(i.due)}${i.ref ? ' · ref ' + esc(i.ref) : ''}</div>
        <div class="row"><button class="btn sm ghost" data-act="invoice" data-id="${i.id}">Download invoice</button>
        <button class="btn sm" disabled>Pay online</button></div></div>`).join('') || '<p class="muted">No invoices yet.</p>'}
      <p class="note">Online payment needs the configured payment gateway. It is not connected in this prototype, so no payment can be recorded here.</p>
    </div>
    <div class="panel"><h2>Payment records</h2>
      ${invoices.some(i => i.status === 'Paid') ? '' : '<p class="muted">No payments recorded yet.</p>'}
      <p class="note">Payments are recorded only after the gateway confirms them on the server.</p>
    </div></div>`;
}

function pAssets() {
  return `<div class="two">
    <div class="panel"><h2>Upload a brand asset</h2>
      <form data-form="asset" class="stack" novalidate>
        <label>Asset name<input name="name"></label>
        <label>Type<select name="type">${['Company logo','Logo variation','Brand guidelines','Event banner','Brochure','Product image','Video','Social creative','Booth design','Presentation'].map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>File<input name="file" type="file" accept=".png,.jpg,.jpeg,.svg,.pdf,.mp4,.pptx"></label>
        <div><button class="btn sm">Submit asset</button></div>
      </form>
      <p class="note">This prototype records the file name and size. Files are checked and stored securely in the live system.</p>
    </div>
    <div class="panel"><h2>Your assets</h2>
      ${assets.map(a => `<div class="item"><b>${esc(a.name)}</b> <span class="muted">${esc(a.type)} · ${esc(a.file)}</span> ${pill(a.status)}</div>`).join('') || '<p class="muted">No assets uploaded yet.</p>'}
    </div></div>`;
}

function pCampaigns() {
  const live = sponsorships.filter(s => s.status === 'Active');
  return `<div class="two">
    <div class="panel"><h2>Request a campaign</h2>
      ${live.length ? `<form data-form="campaign" class="stack" novalidate>
        <label>Campaign name<input name="name"></label>
        <label>Sponsorship<select name="sp">${live.map(s => `<option value="${s.id}">${esc(pkgById(s.pkgId).name)} · ${esc(eventById(s.eventId).title)}</option>`).join('')}</select></label>
        <label>Campaign type<select name="type">${['Event website banner','Sponsor logo placement','Sponsored event listing','Newsletter sponsorship','Social media promotion','Digital brochure','Discount campaign','QR promotion'].map(t => `<option>${t}</option>`).join('')}</select></label>
        <label>Landing page (https)<input name="url" placeholder="https://"></label>
        <label>Start date<input name="start" type="date"></label>
        <label>End date<input name="end" type="date"></label>
        <div><button class="btn sm">Submit for approval</button></div>
      </form>` : '<p class="muted">Campaigns open once one of your sponsorships is active.</p>'}
    </div>
    <div class="panel"><h2>Your campaigns</h2>
      ${campaigns.map(c => `<div class="item"><b>${esc(c.name)}</b> ${pill(c.status)}<div class="muted">${esc(c.type)} · ${c.start ? fdate(c.start) : 'no start'} to ${c.end ? fdate(c.end) : 'no end'}</div></div>`).join('') || '<p class="muted">No campaigns yet.</p>'}
    </div></div>`;
}

function pAnalytics() {
  return `<div class="panel"><h2>Campaign results</h2>
    <p class="muted">No tracking is connected in this prototype, so no impressions, clicks, scans or leads are shown. Figures appear here once live tracking records them.</p>
    ${campaigns.length ? campaigns.map(c => `<div class="item"><b>${esc(c.name)}</b> ${pill(c.status)} <span class="muted">Not measured</span></div>`).join('') : ''}
  </div>
  <div class="panel"><h2>Leads</h2>
    <p class="muted">Leads are captured only with the attendee's consent. No lead capture is connected in this prototype, so none are recorded.</p>
  </div>`;
}

function pMessages() {
  return `<div class="two">
    <div class="panel"><h2>Inbox</h2>
      ${messages.slice().sort((a, b) => b.at - a.at).map(m => `<div class="item">${m.read ? '' : pill('New') + ' '}<b>${esc(m.subject)}</b>
        <span class="muted">${m.from === 'organiser' ? 'from organiser' : 'you'} · ${when(m.at)}</span>
        <p style="margin:4px 0">${esc(m.body)}</p>
        ${m.read ? '' : `<button class="btn sm ghost" data-act="read" data-id="${m.id}">Mark read</button>`}</div>`).join('')}
    </div>
    <div class="panel"><h2>Message the organiser</h2>
      <form data-form="message" class="stack" novalidate>
        <label>Subject<input name="subject"></label>
        <label>Message<textarea name="body" rows="4"></textarea></label>
        <div><button class="btn sm">Send</button></div>
      </form>
    </div></div>`;
}

function pReports() {
  return `<div class="panel"><h2>Download reports</h2>
    <p class="muted">Reports list only your own records.</p>
    <div class="row"><button class="btn sm" data-act="csvApps">Applications (CSV)</button>
    <button class="btn sm" data-act="csvInv">Invoices (CSV)</button>
    <button class="btn sm" data-act="csvBen">Benefit delivery (CSV)</button></div>
    <p class="note">Campaign and lead reports appear once tracking is connected.</p></div>`;
}

function pSupport() {
  return `<div class="two">
    <div class="panel"><h2>Raise a support request</h2>
      <form data-form="ticket" class="stack" novalidate>
        <label>Category<select name="category"><option>Application</option><option>Payment or invoice</option><option>Agreement</option><option>Benefits</option><option>Campaign</option><option>Technical</option><option>Other</option></select></label>
        <label>Priority<select name="priority"><option>Normal</option><option>High</option><option>Urgent</option></select></label>
        <label>Description<textarea name="description" rows="4"></textarea></label>
        <div><button class="btn sm">Send request</button></div>
      </form>
    </div>
    <div class="panel"><h2>Your requests</h2>
      ${tickets.map(t => `<div class="item"><b>${esc(t.category)}</b> ${pill(t.status)} <span class="muted">${esc(t.priority)} · ${when(t.at)}</span><p style="margin:4px 0">${esc(t.description)}</p></div>`).join('') || '<p class="muted">No requests yet.</p>'}
    </div></div>`;
}

const PAGES = {dashboard: ['Dashboard', pDash], opportunities: ['Opportunities', pOpps], applications: ['Applications', () => pApps()],
  sponsorships: ['Sponsorships', () => pSponsorships()], payments: ['Payments and invoices', pPayments], assets: ['Brand assets', pAssets],
  campaigns: ['Campaigns', pCampaigns], analytics: ['Analytics', pAnalytics], messages: ['Messages', pMessages],
  reports: ['Reports', pReports], support: ['Support', pSupport], profile: ['Company profile', pProfile]};

function render() {
  refresh();
  if (!session) { $('#app').innerHTML = loginView(); return; }
  const seg = (location.hash.slice(2) || 'dashboard').split('/');
  if (seg[0] === 'opportunities' && seg[1]) { $('#app').innerHTML = shell('opportunities', 'Opportunity', pOpp(seg[1])); return; }
  if (seg[0] === 'applications' && seg[1]) { $('#app').innerHTML = shell('applications', 'Application', pApps(seg[1])); return; }
  if (seg[0] === 'sponsorships' && seg[1]) { $('#app').innerHTML = shell('sponsorships', 'Sponsorship', pSponsorships(seg[1])); return; }
  const key = PAGES[seg[0]] ? seg[0] : 'dashboard';
  $('#app').innerHTML = shell(key, PAGES[key][0], PAGES[key][1]());
}

const FORMS = {
  profile: f => {
    const next = {};
    ['name','category','website','email','phone','city','description'].forEach(k => next[k] = f.elements[k].value.trim());
    if (!next.name) return toast('Enter the company name.');
    if (next.email && !/^\S+@\S+\.\S+$/.test(next.email)) return toast('Enter a valid company email.');
    if (next.website && !/^https?:\/\//i.test(next.website)) return toast('Website must start with http:// or https://');
    save('sp2_company', Object.assign({}, company, next));
    log('Updated company profile', next.name); toast('Profile saved.'); render();
  },
  apply: f => {
    const e = eventById(f.dataset.ev), pkg = pkgById(f.elements.pkg.value);
    if (!f.elements.terms.checked) return toast('Accept the package terms to continue.');
    if (slotsLeft(pkg) <= 0) return toast('This package is fully taken.');
    if (apps.some(a => a.pkgId === pkg.id && !isSignedOff(a.status))) return toast('You already have an open application for this package.');
    if (Date.now() > new Date(pkg.deadline + 'T23:59').getTime()) return toast('The application deadline has passed.');
    const at = Date.now();
    apps.unshift({id: 'APP' + uid(), eventId: e.id, pkgId: pkg.id, status: 'Submitted', budget: +f.elements.budget.value || 0,
      objectives: f.elements.objectives.value.trim(), message: f.elements.message.value.trim(), at,
      timeline: [{t: at, label: 'Submitted'}]});
    save('sp2_apps', apps); log('Applied for sponsorship', pkg.name + ', ' + e.title);
    toast('Application submitted.'); location.hash = '#/applications';
  },
  asset: f => {
    const name = f.elements.name.value.trim(), file = f.elements.file.files[0];
    if (!name || !file) return toast('Add a name and choose a file.');
    if (file.size > 50 * 1048576) return toast('Files must be 50 MB or smaller.');
    assets.unshift({id: uid(), name, type: f.elements.type.value, file: file.name, size: file.size, status: 'Submitted', at: Date.now()});
    save('sp2_assets', assets); log('Uploaded brand asset', name); toast('Asset submitted for review.'); render();
  },
  campaign: f => {
    const el = f.elements, name = el.name.value.trim(), url = el.url.value.trim();
    if (!name) return toast('Name the campaign.');
    if (!/^https:\/\/\S+$/.test(url)) return toast('The landing page must start with https://');
    if (!el.start.value || !el.end.value || el.end.value < el.start.value) return toast('Choose a start date and a later end date.');
    campaigns.unshift({id: uid(), name, sp: el.sp.value, type: el.type.value, url, start: el.start.value, end: el.end.value, status: 'Submitted'});
    save('sp2_campaigns', campaigns); log('Submitted campaign', name); toast('Campaign submitted for approval.'); render();
  },
  docs: f => {
    const picked = [...f.querySelectorAll('input[name="docs"]:checked')].map(i => i.value);
    if (!picked.length) return toast('Select at least one document to submit.');
    save('sp2_company', Object.assign({}, company, {docs: picked}));
    log('Submitted verification documents', picked.join(', ')); toast('Documents submitted for verification.'); render();
  },
  dispute: f => {
    const sp = sponsorships.find(s => s.id === f.dataset.sp), b = sp && sp.benefits.find(x => x.id === f.dataset.b);
    const note = f.elements.note.value.trim();
    if (!b) return;
    if (!note) return toast('Describe what is missing or wrong.');
    b.status = 'Disputed'; b.note = note; pending = null;
    save('sp2_sponsorships', sponsorships); log('Reported benefit problem', b.name); toast('Reported to the organiser.'); render();
  },
  message: f => {
    const subject = f.elements.subject.value.trim(), body = f.elements.body.value.trim();
    if (!subject || !body) return toast('Add a subject and a message.');
    messages.unshift({id: uid(), from: 'sponsor', subject, body, at: Date.now(), read: true});
    save('sp2_messages', messages); log('Messaged organiser', subject); toast('Message sent.'); render();
  },
  ticket: f => {
    const description = f.elements.description.value.trim();
    if (description.length < 10) return toast('Describe the problem in a few sentences.');
    tickets.unshift({id: uid(), category: f.elements.category.value, priority: f.elements.priority.value, description, status: 'Open', at: Date.now()});
    save('sp2_tickets', tickets); log('Raised support request', f.elements.category.value); toast('Request sent.'); render();
  }
};

document.addEventListener('submit', e => {
  const k = e.target.dataset.form;
  if (!k) return;
  e.preventDefault();
  FORMS[k](e.target);
});

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const a = t.dataset.act, id = t.dataset.id;
  if (a === 'signin') {
    session = {email: SPONSOR.email, at: Date.now()};
    save('sp2_session', session); log('Signed in', 'Sponsor portal (practice)');
    location.hash = '#/dashboard'; render(); return;
  }
  if (a === 'logout') {
    log('Signed out', 'Sponsor portal');
    session = null; save('sp2_session', null); location.hash = ''; render(); return;
  }
  if (a === 'withdraw') { pending = {type: 'withdraw', id}; render(); return; }
  if (a === 'withdrawConfirm') {
    const x = apps.find(y => y.id === id); pending = null;
    if (!x || !['Submitted', 'Under review'].includes(x.status)) return render();
    x.status = 'Withdrawn'; x.timeline.push({t: Date.now(), label: 'Withdrawn by sponsor'});
    save('sp2_apps', apps); log('Withdrew application', id); toast('Application withdrawn.'); render(); return;
  }
  if (a === 'cancelPending') { pending = null; render(); return; }
  if (a === 'dispute') { pending = {type: 'dispute', sp: t.dataset.sp, b: t.dataset.b}; render(); return; }
  if (a === 'read') {
    const m = messages.find(x => x.id === id); if (m) { m.read = true; save('sp2_messages', messages); }
    render(); return;
  }
  if (a === 'invoice') {
    const i = invoices.find(x => x.id === id); if (!i) return;
    const sp = sponsorships.find(s => s.id === i.sponsorshipId), p = sp && pkgById(sp.pkgId), ev = sp && eventById(sp.eventId);
    const tax = Math.round(i.amount * TAX);
    download(i.id + '-invoice.txt', ['FOYER SPONSORSHIP INVOICE (demo, not a tax invoice)', '', 'Invoice: ' + i.id,
      'Package: ' + (p ? p.name : ''), 'Event: ' + (ev ? ev.title : ''), 'Amount: ' + inr(i.amount), 'GST (18%): ' + inr(tax),
      'Total: ' + inr(i.amount + tax), 'Due: ' + fdate(i.due), 'Status: ' + i.status].join('\n'), 'text/plain');
    log('Downloaded invoice', i.id); return;
  }
  if (a === 'csvApps') {
    download('applications.csv', csv([['Application', 'Package', 'Event', 'Budget', 'Status', 'Submitted']].concat(apps.map(x =>
      [x.id, pkgById(x.pkgId).name, eventById(x.eventId).title, x.budget, x.status, new Date(x.at).toISOString()]))), 'text/csv');
    return;
  }
  if (a === 'csvInv') {
    download('invoices.csv', csv([['Invoice', 'Amount', 'GST', 'Total', 'Due', 'Status']].concat(invoices.map(i =>
      [i.id, i.amount, Math.round(i.amount * TAX), invTotal(i), i.due, i.status]))), 'text/csv');
    return;
  }
  if (a === 'csvBen') {
    download('benefits.csv', csv([['Sponsorship', 'Benefit', 'Due', 'Status', 'Note']].concat(sponsorships.flatMap(s =>
      s.benefits.map(b => [s.id, b.name, b.dueDate, b.status, b.note])))), 'text/csv');
    return;
  }
});

window.addEventListener('hashchange', () => { pending = null; render(); });
render();