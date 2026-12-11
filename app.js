// CareTrail — state + router + views. Demo data is fictional (seed.js). AI voice notes via /api/transcribe.
const KEY = 'caretrail-v2', WELCOME_KEY = 'caretrail-welcome-dismissed';
let S = load();
const ui = { type: 'All', doctor: '', q: '', docType: 'All', docSort: 'desc' };

/* ---------- state ---------- */
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch (e) {}
  return structuredClone(SEED);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Browser storage is full — this change will not survive a refresh.'); }
}
const snapshot = () => JSON.stringify(S);
function log(text) { S.activity.unshift({ at: nowStamp(), by: S.currentUser, text }); }
// Save, log, navigate/re-render, and optionally offer Undo (restores the snapshot taken before the change).
function commit({ text, hash, msg, undo } = {}) {
  if (text) log(text);
  save();
  hash && location.hash !== hash ? (location.hash = hash) : render();
  if (msg) toast(msg, undo);
}

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = d => new Date(String(d).slice(0, 10) + 'T00:00');
const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const fmt = d => d ? D(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const monthOf = d => D(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const daysUntil = d => Math.round((D(d) - D(DEMO_TODAY)) / 864e5);
const addDays = (d, n) => { const x = D(d); x.setDate(x.getDate() + n); return iso(x); };
const nowStamp = () => DEMO_TODAY + 'T' + new Date().toTimeString().slice(0, 5);
let seq = 0;
const uid = p => p + Date.now().toString(36) + (seq++).toString(36);
const find = (list, id) => S[list].find(x => x.id === id);
const who = id => { const n = find('members', id)?.name.split(' ') || ['Someone']; return n[0].startsWith('Dr') ? n.slice(0, 2).join(' ') : n[0]; };
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
const me = () => find('members', S.currentUser);
// Access levels: the patient owns the record and decides who sees it.
const ACCESS = { Owner: 'The patient — decides who has access', 'Full access': 'Can add and manage sharing', 'Can add': 'Can add visits, updates and documents', 'View only': 'Can only view' };
const hasAccess = m => !m.invited && (!m.expires || m.expires >= DEMO_TODAY);
const canEdit = () => ['Owner', 'Full access', 'Can add'].includes(me().role);
const canShare = () => ['Owner', 'Full access'].includes(me().role);
const owner = () => S.members.find(m => m.role === 'Owner');
const UPDATE_KINDS = ['Symptom', 'Appointment or call', 'Medicine pickup', 'Test result', 'Other'];
const activeMeds = () => S.medications.filter(m => m.status !== 'Stopped');
const docsOf = vid => S.documents.filter(d => d.visitId === vid);
const notesOf = vid => S.voiceNotes.filter(n => n.visitId === vid);
const changesOf = vid => S.medChanges.filter(c => c.visitId === vid);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pill = (cls, text) => `<span class="pill ${cls}">${esc(text)}</span>`;
const opts = (list, sel) => list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`; }).join('');
let fid = 0;
const field = (label, name, val = '', type = 'text', cls = '', extra = '') => { const id = 'f' + ++fid; return `<div class="${cls}"><label for="${id}">${label}</label>${type === 'textarea' ? `<textarea id="${id}" name="${name}" ${extra}>${esc(val)}</textarea>` : `<input id="${id}" type="${type}" name="${name}" value="${esc(val)}" ${extra}>`}</div>`; };
const visitLink = v => v ? `<a href="#/visit/${v.id}">${esc(v.doctorName)} · ${fmt(v.date)}</a>` : '<span class="muted">—</span>';
const back = (href, label) => `<a class="back" href="${href}">${icon('back')} ${label}</a>`;
const section = (ic, title, extra = '') => `<div class="sec-h"><h2>${icon(ic)} ${title}</h2>${extra}</div>`;
const readFile = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
function compressImage(file) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', 0.7));
    };
    readFile(file).then(u => (img.src = u));
  });
}
function toast(msg, undoSnapshot) {
  const t = document.getElementById('toast');
  t.innerHTML = esc(msg) + (undoSnapshot ? ' <button class="linkbtn" data-act="undo">Undo</button>' : '');
  t._undo = undoSnapshot; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), undoSnapshot ? 6000 : 2600);
}

/* ---------- icons (signifiers) ---------- */
const ICONS = {
  visit: '<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2a4 4 0 0 0 8 0v-2"/><circle cx="19" cy="12" r="2"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  med: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
  note: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  packet: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  family: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.3 0 4 1.6 4.5 4.5"/>',
  chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"/>',
  spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>'
};
const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- flags (computed from the record, §7.6) ---------- */
const SEV = { High: 0, Medium: 1, Low: 2 };
function computeFlags() {
  const f = [];
  S.visits.filter(v => v.status === 'Completed' && v.followUpDate).forEach(v => {
    const booked = S.visits.some(x => x.id !== v.id && x.date > v.date && x.doctorName === v.doctorName && x.status !== 'Cancelled');
    const days = daysUntil(v.followUpDate);
    if (booked || days > 60) return;
    f.push(days < 0
      ? { key: 'fu-' + v.id, severity: 'High', title: `Follow-up with ${v.doctorName} overdue since ${fmt(v.followUpDate)}`, why: `${v.specialty} asked to see her again; no follow-up visit is recorded.`, action: 'Book the follow-up, then add it as an upcoming visit.', href: `#/visit/${v.id}` }
      : { key: 'fu-' + v.id, severity: 'High', title: `${v.specialty} follow-up due ${fmt(v.followUpDate)} — not booked`, why: `${v.doctorName} asked to see her in ${days} days; no appointment is recorded yet.`, action: 'Call the office to book, then add it as an upcoming visit.', href: `#/visit/${v.id}` });
  });
  S.medications.filter(m => m.status !== 'Stopped' && m.perDay > 0).forEach(m => {
    const days = Math.floor(m.tabletsRemaining / m.perDay);
    if (days <= 7) f.push({ key: `refill-${m.id}-${m.tabletsRemaining}`, severity: 'Medium', title: `${m.name} refill: ~${days} days left`, why: `${m.tabletsRemaining} tablets remaining at ${m.perDay}/day. Running out of ${m.purpose.toLowerCase()} medicine is risky.`, action: 'Pick up the refill, then update the tablet count on Medicines.', href: '#/meds' });
  });
  const labs = S.documents.filter(d => d.results).sort((a, b) => a.date.localeCompare(b.date));
  [...new Set(labs.flatMap(d => d.results.map(r => r.test)))].forEach(test => {
    const hits = labs.map(d => ({ d, r: d.results.find(r => r.test === test) })).filter(x => x.r).slice(-2);
    if (hits.length === 2 && hits.every(x => x.r.flag)) f.push({ key: `trend-${test}-${hits[1].d.id}`, severity: 'Medium', title: `${test} abnormal twice: ${hits[0].r.value} → ${hits[1].r.value}`, why: `Flagged in both the ${fmt(hits[0].d.date)} and ${fmt(hits[1].d.date)} reports.`, action: 'Raise it at the next visit; ask when to recheck.', href: `#/doc/${hits[1].d.id}` });
  });
  S.visits.filter(v => v.status === 'Completed' && !v.doctorComments && !v.outcome).forEach(v =>
    f.push({ key: 'nosum-' + v.id, severity: 'Low', title: `${v.doctorName} visit (${fmt(v.date)}) has no summary`, why: 'Without the doctor\'s comments, nobody with access can see what was decided.', action: 'Add the doctor\'s comments or a voice note.', href: `#/visit/${v.id}` }));
  const last = S.visits.filter(v => v.status === 'Completed').map(v => v.date).sort().pop();
  if (S.parent.conditions.length && (!last || daysUntil(last) < -90)) f.push({ key: 'novisit-' + (last || 'none'), severity: 'Low', title: 'No visit in over 90 days', why: 'She has chronic conditions that need regular review.', action: 'Schedule a primary care check-in.', href: '#/add' });
  return f.filter(x => { const s = S.flagStatus[x.key]; return !s || (s.status === 'Snoozed' && s.until <= DEMO_TODAY); })
    .sort((a, b) => SEV[a.severity] - SEV[b.severity]);
}

/* ---------- timeline ---------- */
const medEvent = c => { const m = find('medications', c.medicationId), v = find('visits', c.visitId); return { type: 'med', date: c.date, title: `${m.name}: ${c.kind.toLowerCase()}`, sum: `${c.oldDose ? c.oldDose + ' → ' : ''}${c.newDose} — ${c.reason}`, by: v?.createdBy, href: '#/meds', doctor: v?.doctorName, text: m.purpose }; };
const TYPES = { visit: 'Visit', lab: 'Lab', doc: 'Document', med: 'Medicine', note: 'Update' };
const FILTERS = { All: [null, null], Visits: [['visit'], 'visit'], 'Labs & reports': [['lab', 'doc'], 'lab'], Medicines: [['med'], 'med'], Updates: [['note'], 'note'] };
function events() {
  const ev = [];
  S.visits.forEach(v => {
    const n = notesOf(v.id).length, d = docsOf(v.id).length, c = changesOf(v.id).length;
    ev.push({ type: v.specialty === 'Lab draw' ? 'lab' : 'visit', date: v.date, title: `${v.doctorName} · ${v.specialty}`, sum: v.status === 'Completed' ? (v.outcome || v.purpose) : v.purpose, status: v.status, by: v.createdBy, href: `#/visit/${v.id}`, doctor: v.doctorName,
      attach: [n && `${icon('mic')} Voice note`, d && `${icon('clip')} ${plural(d, 'document')}`, c && `${icon('med')} ${plural(c, 'medicine change')}`].filter(Boolean),
      text: [v.purpose, v.clinic, v.doctorComments, v.nextSteps, ...notesOf(v.id).map(x => x.transcript), ...docsOf(v.id).map(x => x.title)].join(' ') });
  });
  S.documents.forEach(d => { const v = find('visits', d.visitId); ev.push({ type: 'doc', attached: !!v, date: d.date, title: `${d.type}: ${d.title}`, sum: d.summary || (v ? `From the ${v.doctorName} visit` : (d.source || 'Uploaded to timeline')), by: d.uploadedBy, href: `#/doc/${d.id}`, doctor: v?.doctorName, text: [d.source, ...(d.results || []).map(r => r.test), ...(d.items || []), d.findings].join(' ') }); });
  S.medChanges.forEach(c => ev.push(medEvent(c)));
  S.notes.forEach(n => ev.push({ type: 'note', date: n.date, title: n.kind || 'Update', sum: n.text, by: n.createdBy, text: n.kind || '' }));
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}
function entry(e) {
  const tag = e.href ? 'a' : 'div';
  const badge = e.status && e.status !== 'Completed' ? ' ' + pill(e.status === 'Scheduled' ? 'ok' : 'neutral', e.status === 'Scheduled' ? 'Upcoming' : e.status) : '';
  return `<${tag} class="entry t-${e.type}" ${e.href ? `href="${e.href}"` : ''}><span class="eicon">${icon(e.type)}</span><div class="ecard"><div class="entry-body">
    <div class="entry-top"><span class="type">${TYPES[e.type]}${badge}</span><span class="muted">${fmt(e.date)}</span></div>
    <div class="entry-title">${esc(e.title)}</div><div class="entry-sum">${esc(e.sum)}</div>
    ${e.attach?.length ? `<div class="attach">${e.attach.join('')}</div>` : ''}
    ${e.by ? `<div class="by">Added by ${esc(who(e.by))}</div>` : ''}</div>${e.href ? icon('chev', 'chev') : ''}</div></${tag}>`;
}
function feed() {
  const q = ui.q.trim().toLowerCase(), [types] = FILTERS[ui.type];
  // Documents attached to a visit are shown inside that visit, except when looking for labs/reports or searching.
  const showAttached = ui.type === 'Labs & reports' || q;
  const list = events().filter(e => (!types || types.includes(e.type)) && (showAttached || !e.attached) && (!ui.doctor || e.doctor === ui.doctor) && (!q || [e.title, e.sum, e.doctor, e.text].join(' ').toLowerCase().includes(q)));
  if (!list.length) return `<div class="empty">Nothing matches${q ? ` “${esc(ui.q)}”` : ''}. <button class="linkbtn dark" data-act="clear-filters">Clear filters</button></div>`;
  let cur = '', out = '';
  list.forEach(e => { const m = monthOf(e.date); if (m !== cur) { cur = m; out += `<div class="month">${m}</div>`; } out += entry(e); });
  return out;
}

/* ---------- shared pieces ---------- */
function flagRow(f, full) {
  const acts = full && canEdit() ? `<div class="flag-actions" id="fa-${f.key}"><button class="btn sm" data-act="flag-done" data-k="${f.key}">Mark done</button><button class="btn sm ghost" data-act="flag-snooze" data-k="${f.key}" data-v="7">Snooze 7 days</button><button class="btn sm ghost" data-act="flag-snooze" data-k="${f.key}" data-v="30">Snooze 30 days</button></div>` : '';
  const body = `${pill(f.severity, f.severity)}<div class="grow"><b>${esc(f.title)}</b><div class="small muted">${esc(f.why)}</div><div class="small"><b class="inline">What to do:</b> ${esc(f.action)}</div>${acts}</div>`;
  return full ? `<div class="flag-row">${body}<a class="btn sm ghost" href="${f.href}">Open</a></div>` : `<a class="flag-row" href="${f.href}">${body}${icon('chev', 'chev')}</a>`;
}
function docPaper(d) {
  if (d.fileUrl) return d.fileUrl.startsWith('data:image') ? `<div class="paper"><img src="${d.fileUrl}" alt="${esc(d.title)}"></div>` : `<div class="paper"><b>${esc(d.title)}</b><p><a href="${d.fileUrl}" target="_blank" download="${esc(d.title)}.pdf">Open PDF</a></p></div>`;
  const xray = /x-ray/i.test(d.title);
  const body = d.results ? resultsTable(d)
    : d.items ? `<p class="rx">℞</p><ul class="clean">${d.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><p class="small muted">Prescriber: ${esc(d.source)}</p>`
    : `<div class="${xray ? 'film' : 'ecg'}"></div><p><b>Findings:</b> ${esc(d.findings)}</p>`;
  return `<div class="paper ${xray ? 'xray' : ''}"><span class="stamp">DEMO</span><div class="small muted">${esc(d.source)}</div><b>${esc(d.title)}</b>
    <div class="small">Patient: ${esc(S.parent.fullName)} · DOB ${fmt(S.parent.dob)} · ${fmt(d.date)}</div>${body}</div>`;
}
const prevResult = (test, d) => S.documents.filter(x => x.results && x.id !== d.id && x.date < d.date).sort((a, b) => b.date.localeCompare(a.date))
  .map(x => ({ x, r: x.results.find(r => r.test.toLowerCase() === test.toLowerCase()) })).find(o => o.r);
const resultsTable = d => `<table><tr><th>Test</th><th>Result</th><th>Range</th><th>Last time</th></tr>${d.results.map(r => { const p = prevResult(r.test, d);
  return `<tr><td>${esc(r.test)}</td><td class="${r.flag}">${esc(r.value)} ${r.flag ? `<b>${r.flag}</b>` : ''}</td><td>${esc(r.range)}</td><td class="small muted">${p ? `${esc(p.r.value)} · ${fmt(p.x.date)}` : '—'}</td></tr>`; }).join('')}</table>`;
function aiDocPanel(d) {
  if (!d.summary && !d.results?.length && !d.items?.length) return '';
  return `<div class="review">${d.summary ? `<p><b>${icon('spark')} What it shows:</b> ${esc(d.summary)}</p>` : ''}${d.results?.length ? resultsTable(d) : ''}
    ${d.items?.length ? `<ul class="clean">${d.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${d.ask ? `<p class="small"><b>Ask the doctor:</b> ${esc(d.ask)}</p>` : ''}</div>`;
}
const docCard = d => `<a class="doccard" href="#/doc/${d.id}"><div class="thumb">${docPaper(d)}</div><div class="meta"><b>${esc(d.title)}</b><div class="muted">${esc(d.type)} · ${fmt(d.date)}</div></div></a>`;
function voiceNote(n) {
  const t = n.takeaways || {};
  return `<div class="voice"><div class="between"><h3>${icon('mic')} ${esc(n.title)}</h3><span class="small muted">Recorded by ${esc(who(n.recordedBy))} · ${fmt(n.recordedAt)}</span></div>
    ${n.audioUrl ? `<audio controls preload="metadata" src="${n.audioUrl}" id="a-${n.id}"></audio>
    <div class="row"><span class="small muted">Speed</span><button class="btn sm ghost speed on" data-act="speed" data-id="a-${n.id}" data-v="1">1x</button><button class="btn sm ghost speed" data-act="speed" data-id="a-${n.id}" data-v="1.5">1.5x</button><a class="btn sm ghost" href="${n.audioUrl}" download="${esc(n.title)}">Download</a></div>` : ''}
    <div class="grid2"><div><h4>Three takeaways ${n.ai ? pill('ok', 'AI · reviewed') : ''}</h4>${[['What changed', t.changed], ['What to do next', t.next], ['What to watch for', t.watch]].map(([k, v]) => `<div class="take"><b>${k}</b>${v ? esc(v) : '<span class="muted">—</span>'}</div>`).join('')}</div>
    <div><h4>What the doctor said (transcript)</h4><div class="transcript">${n.transcript ? esc(n.transcript) : '<span class="muted">No transcript.</span>'}</div></div></div></div>`;
}
const disclose = (ic, label, inner) => `<details class="disclose"><summary class="btn ghost">${icon(ic)} ${label}</summary><div class="card">${inner}</div></details>`;
function welcome() {
  if (localStorage.getItem(WELCOME_KEY)) return '';
  const first = S.parent.fullName.split(' ')[0];
  return `<section class="card welcome"><div class="between"><h2>Welcome to CareTrail</h2><button class="btn sm ghost" data-act="dismiss-welcome">Got it</button></div>
    <p>This is <b>${esc(first)}'s health record</b>. ${esc(first)} decides who can see it. Everyone she shares it with sees the same timeline, so nobody has to re-tell what the doctor said.</p>
    <ol class="steps"><li><b>Read the story.</b> Newest first. Tap any entry to open it.</li>
    <li><b>Check “Needs attention”.</b> CareTrail watches for missed follow-ups, refills running out and worrying lab trends.</li>
    <li><b>After a doctor visit, tap “+ Add visit”</b> and record the doctor. AI writes the takeaways and suggests updates for you to check.</li></ol></section>`;
}

/* ---------- views ---------- */
const views = {
  ''() {
    const p = S.parent, flags = computeFlags(), doctors = [...new Set(S.visits.map(v => v.doctorName))];
    return `${welcome()}<div class="layout"><aside class="side">
    <section class="card hero"><div class="hero-top"><span class="avatar lg">${initials(p.fullName)}</span>
      <div class="grow"><h1>${esc(p.fullName)}</h1><div class="muted small">${p.age} · ${esc(p.city)} · ${esc(p.coverage)} · <a href="#/profile">View profile ›</a></div></div></div>
      <div>${p.conditions.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>
      <div class="stats"><a href="#/meds"><b>${activeMeds().length}</b><span>active medicines</span></a><a href="#/docs"><b>${S.documents.length}</b><span>documents</span></a><a href="#/flags"><b>${flags.length}</b><span>need attention</span></a></div></section>
    <section class="card attention ${flags.length ? '' : 'clear'}">${section('alert', flags.length ? `${plural(flags.length, 'thing')} need${flags.length === 1 ? 's' : ''} attention` : 'Nothing needs attention', '<a href="#/flags" class="small">Manage</a>')}
      ${flags.length ? flags.map(f => flagRow(f)).join('') : '<p class="muted">All follow-ups, refills and lab trends look fine.</p>'}</section></aside>
    <div class="maincol">${section('clock', 'Timeline', canEdit() ? `<a class="btn sm" href="#/add">${icon('plus')} Add visit</a>` : '')}
    <div class="toolbar"><input type="search" placeholder="Search: drug, doctor, symptom…" aria-label="Search the timeline" data-input="q" value="${esc(ui.q)}">
      <select data-change="doctor" aria-label="Filter by doctor"><option value="">All doctors</option>${opts(doctors, ui.doctor)}</select></div>
    <div class="chiprow"><div class="chips" role="group" aria-label="Show">${Object.entries(FILTERS).map(([k, [, ic]]) => `<button class="chip ${ic ? 't-' + ic : ''} ${ui.type === k ? 'on' : ''}" data-act="type" data-v="${k}" aria-pressed="${ui.type === k}">${ic ? icon(ic) : ''}${k}</button>`).join('')}</div>
    ${canEdit() ? disclose('note', 'Add update', `<form data-form="note"><label>What kind of update?</label><div class="seg">${UPDATE_KINDS.map((k, i) => `<label><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${k}</span></label>`).join('')}</div>
      <label>What happened?<textarea name="text" required placeholder="e.g. Ankles more swollen since Tuesday · Booked Dr. Chen for Jan 20 · Picked up amlodipine at CVS"></textarea></label><div class="row form-actions"><button class="btn">Save update</button><span class="small muted">Everyone Margaret shares with will see it.</span></div></form>`) : ''}</div>
    <div id="feed">${feed()}</div></div></div>`;
  },

  visit(id) {
    const v = find('visits', id); if (!v) return notFound();
    const changes = changesOf(id), docs = docsOf(id), notes = notesOf(id);
    return `${back('#/', 'Timeline')}
    <section class="card"><div class="between"><div><div class="small muted">${fmt(v.date)} · ${esc(v.clinic)}</div><h1>${esc(v.doctorName)}</h1><div>${esc(v.specialty)} ${pill(v.status === 'Completed' ? 'ok' : 'neutral', v.status === 'Scheduled' ? 'Upcoming' : v.status)}</div></div>
      ${canEdit() ? `<div class="row"><a class="btn sm ghost" href="#/edit/${v.id}">Edit</a><button class="btn sm danger" data-act="del-visit" data-id="${v.id}">Delete</button></div>` : ''}</div>
      <p style="margin-top:10px"><b>Purpose:</b> ${esc(v.purpose)}</p><div class="by">Added by ${esc(who(v.createdBy))} · ${fmt(v.createdAt)}</div></section>
    <div class="layout visit"><div class="maincol">${section('mic', 'What the doctor said')}
    ${notes.map(voiceNote).join('') || `<p class="muted">No voice note yet. Record the doctor (with their permission) and AI will write the transcript and takeaways.</p>`}
    ${canEdit() ? disclose('mic', 'Add voice note', voiceForm(v)) : ''}</div><aside class="side-r">
    ${section('note', 'Visit notes')}
    <section class="card"><dl class="kv">
      ${v.questions.length ? `<dt>Family's questions</dt><dd><ul class="clean">${v.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></dd>` : ''}
      <dt>Doctor's comments</dt><dd>${esc(v.doctorComments) || '<span class="muted">Not recorded yet</span>'}</dd>
      <dt>Outcome</dt><dd>${esc(v.outcome) || '—'}</dd><dt>Next steps</dt><dd>${esc(v.nextSteps) || '—'}</dd>
      <dt>Follow-up</dt><dd>${v.followUpDate ? fmt(v.followUpDate) : '—'}</dd></dl></section>
    ${section('clip', `Documents (${docs.length})`)}
    ${docs.length ? `<div class="docgrid">${docs.map(docCard).join('')}</div>` : '<p class="muted">No documents attached.</p>'}
    ${canEdit() ? disclose('clip', 'Upload document', docForm(id)) : ''}
    ${section('med', 'Medicine changes at this visit')}
    ${changes.length ? changes.map(c => entry({ ...medEvent(c), by: '' })).join('') : '<p class="muted">No medicine changes.</p>'}</aside></div>`;
  },

  add() { return visitForm(); },
  edit(id) { return visitForm(find('visits', id)); },

  flags() {
    const flags = computeFlags(), resolved = Object.entries(S.flagStatus).filter(([, s]) => s.status === 'Done');
    return `${back('#/', 'Timeline')}<h1>Needs attention</h1><p class="muted">CareTrail checks the record for missed follow-ups, refills running out, lab values that stay abnormal, and visits with no summary.</p>
    <section class="card">${flags.length ? flags.map(f => flagRow(f, true)).join('') : '<p class="muted">Nothing needs attention right now.</p>'}</section>
    <h2>Resolved</h2><section class="card">${resolved.length ? resolved.map(([, s]) => `<div class="flag-row">${pill('ok', 'Done')}<div><b>${esc(s.title)}</b><div class="small muted">${s.note ? esc(s.note) + ' — ' : ''}resolved by ${esc(who(s.by))} · ${fmt(s.at)}</div></div></div>`).join('') : '<p class="muted">No resolved items yet.</p>'}</section>`;
  },

  meds() {
    const active = activeMeds(), stopped = S.medications.filter(m => m.status === 'Stopped');
    return `<h1>Medicines</h1><p class="muted">What she takes now, what changed and why. Update the tablet count after a refill.</p>
    <section class="card"><h2>Taking now (${active.length})</h2>${active.map(m => {
      const days = m.perDay ? Math.floor(m.tabletsRemaining / m.perDay) : null;
      return `<div class="med"><div class="between"><div class="grow"><b>${esc(m.name)} ${esc(m.dose)}</b> ${m.status === 'Changed' ? pill('Medium', 'Dose changed') : ''}<div class="small muted">${esc(m.frequency)} · for ${esc(m.purpose.toLowerCase())} · since ${fmt(m.startDate)}</div>
        <div class="small">Prescribed by ${esc(m.prescribedBy)}${m.visitId ? ' · ' + visitLink(find('visits', m.visitId)) : ''}</div></div>
        <div class="qtybox"><span class="small muted">Tablets left</span><div class="stepper">${canEdit() ? `<button class="btn sm ghost" data-act="qty" data-id="${m.id}" data-v="-1" aria-label="One less">−</button>` : ''}<input class="qty" type="number" min="0" value="${m.tabletsRemaining}" data-change="tablets" data-id="${m.id}" ${canEdit() ? '' : 'disabled'} aria-label="Tablets left for ${esc(m.name)}">${canEdit() ? `<button class="btn sm ghost" data-act="qty" data-id="${m.id}" data-v="30" aria-label="Add 30 (refill)">+30</button>` : ''}</div>
        <span class="small ${days !== null && days <= 7 ? 'warn-text' : 'muted'}">${days === null ? 'Taken as needed' : `≈ ${days} days left`}</span></div></div>
        ${days !== null ? `<div class="bar ${days <= 7 ? 'warn' : ''}"><i style="width:${Math.min(100, days / 90 * 100)}%"></i></div>` : ''}</div>`;
    }).join('')}</section>
    <section class="card"><h2>What changed</h2>${S.medChanges.slice().sort((a, b) => b.date.localeCompare(a.date)).map(c => { const m = find('medications', c.medicationId); return `<div class="med"><b>${esc(m.name)}</b> — ${esc(c.kind)} · ${fmt(c.date)}<div>${c.oldDose ? esc(c.oldDose) + ' → ' : ''}<b>${esc(c.newDose)}</b></div><div class="small muted">${esc(c.reason)} · decided at ${visitLink(find('visits', c.visitId))}</div></div>`; }).join('')}</section>
    <section class="card"><h2>Stopped</h2>${stopped.map(m => `<div class="med"><b>${esc(m.name)} ${esc(m.dose)}</b><div class="small muted">${fmt(m.startDate)} → stopped ${fmt(m.stopDate)}</div><div class="small">${esc(m.stopReason)}</div></div>`).join('') || '<p class="muted">None.</p>'}</section>`;
  },

  docs() {
    const types = ['All', 'Lab report', 'Prescription', 'Discharge summary', 'Imaging', 'Other'];
    const list = S.documents.filter(d => ui.docType === 'All' || d.type === ui.docType).sort((a, b) => ui.docSort === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
    return `<div class="between"><h1>Documents</h1><button class="btn sm ghost" data-act="docsort">Sort: ${ui.docSort === 'desc' ? 'newest first' : 'oldest first'}</button></div>
    <p class="muted">Every lab report, prescription and scan, each linked to the visit it came from.</p>
    <div class="chips">${types.map(t => `<button class="chip ${ui.docType === t ? 'on' : ''}" data-act="doctype" data-v="${t}" aria-pressed="${ui.docType === t}">${t}</button>`).join('')}</div>
    ${canEdit() ? disclose('clip', 'Upload document', docForm('')) : ''}
    ${list.length ? `<div class="docgrid">${list.map(docCard).join('')}</div>` : '<div class="empty">No documents of this type.</div>'}`;
  },

  doc(id) {
    const d = find('documents', id); if (!d) return notFound();
    const v = find('visits', d.visitId);
    return `${v ? back('#/visit/' + v.id, 'Back to visit') : back('#/docs', 'Documents')}<h1>${esc(d.title)}</h1>
    <p class="muted">${esc(d.type)} · ${fmt(d.date)} · From visit: ${visitLink(v)} · Uploaded by ${esc(who(d.uploadedBy))} on ${fmt(d.uploadedAt)} ${d.ai ? pill('ok', 'AI-read · reviewed') : ''}</p>
    <div class="layout visit"><div class="maincol">${docPaper(d)}</div><aside class="side-r">${d.fileUrl ? aiDocPanel(d) || '<p class="muted">No details extracted.</p>' : `<div class="review"><p class="small muted">Demo document. Uploaded reports are read by AI: results, a plain-language summary and comparison with last time.</p></div>`}</aside></div>`;
  },

  packet(id) {
    if (id) {
      const p = S.packets.find(x => x.id === id); if (!p) return notFound();
      return `<div class="between no-print">${back('#/packet', 'For doctors')}<div class="row"><button class="btn sm ghost" data-act="share" data-id="${p.id}">Share read-only link</button><button class="btn sm" data-act="print">Print / save as PDF</button></div></div><div id="share" class="no-print"></div>${packetDoc(p)}`;
    }
    return `<h1>For doctors</h1><p class="muted">Seeing a new doctor or getting a second opinion? Create a packet so they get the full story in five minutes.</p>
    <section class="card"><h3>The packet includes</h3><ol class="steps compact"><li>Patient summary: conditions, allergies, emergency contact</li><li>Medicines she takes now</li><li>One line per visit</li><li>Visit summaries with the doctor's takeaways</li><li>Lab reports, prescriptions and scans</li><li>Anything that still needs attention</li></ol>
    <form data-form="packet"><div class="form-grid">${field('From', 'from', addDays(DEMO_TODAY, -183), 'date', '', 'required')}${field('To', 'to', DEMO_TODAY, 'date', '', 'required')}</div>
      <div class="row form-actions"><button class="btn">${icon('packet')} Create packet</button><span class="small muted">You can print it or share a read-only link.</span></div></form></section>
    <h2>Earlier packets</h2><section class="card">${S.packets.length ? S.packets.map(p => `<a class="flag-row" href="#/packet/${p.id}"><div class="grow"><b>${fmt(p.from)} – ${fmt(p.to)}</b><div class="small muted">Created by ${esc(who(p.by))} · ${fmt(p.at)} · ${plural(p.visits, 'visit')}, ${plural(p.docs, 'document')}</div></div>${icon('chev', 'chev')}</a>`).join('') : '<p class="muted">No packets yet.</p>'}</section>`;
  },

  sharing() {
    const o = owner(), first = o.name.split(' ')[0], people = S.members.filter(m => !m.invited), invites = S.members.filter(m => m.invited);
    const levelCtl = m => canShare() && m.role !== 'Owner' && m.id !== S.currentUser
      ? `<select class="lvl" data-change="role" data-id="${m.id}" aria-label="Access for ${esc(m.name)}">${opts(Object.keys(ACCESS).filter(k => k !== 'Owner'), m.role)}</select><button class="btn sm danger" data-act="remove-access" data-id="${m.id}">Remove</button>`
      : pill(m.role === 'Owner' ? 'ok' : 'neutral', m.role);
    const person = m => `<div class="person"><span class="avatar">${initials(m.name)}</span><div class="grow"><b>${esc(m.name)}</b>${m.id === S.currentUser ? ' <span class="small muted">(you)</span>' : ''}
      <div class="small muted">${esc(m.relation)} · ${esc(m.city)}${m.grantedBy ? ` · given by ${esc(who(m.grantedBy))}, ${fmt(m.joined)}` : ''}</div>
      ${m.expires ? `<div class="small ${hasAccess(m) ? '' : 'warn-text'}">${hasAccess(m) ? `Access ends ${fmt(m.expires)}` : `Access ended ${fmt(m.expires)}`}</div>` : ''}</div><div class="row">${levelCtl(m)}</div></div>`;
    return `<div class="layout"><aside class="side">
      <section class="card"><h2>${icon('family')} Who can see ${esc(first)}'s timeline</h2>
      <p class="small">${esc(first)} owns this record and decides who has access. She can remove anyone at any time.${me().role === 'Full access' ? ` She has allowed you to manage sharing for her.` : ''}</p>
      <dl class="kv small">${Object.entries(ACCESS).map(([k, v]) => `<dt>${pill(k === 'Owner' ? 'ok' : 'neutral', k)}</dt><dd>${v}</dd>`).join('')}</dl></section>
      <section class="card"><h3>Seeing a new doctor?</h3><p class="small muted">Give them a read-only summary instead of an account.</p><a class="btn sm ghost" href="#/packet">${icon('packet')} Create a doctor packet</a></section>
      <section class="card"><label>Demo: view the app as<select data-change="user">${opts(S.members.filter(hasAccess).map(m => [m.id, `${m.name} (${m.role})`]), S.currentUser)}</select></label></section></aside>
    <div class="maincol">${section('family', `People with access (${people.filter(hasAccess).length})`)}
      <section class="card">${people.map(person).join('')}</section>
      ${invites.length ? `${section('clock', 'Invited, not joined yet')}<section class="card">${invites.map(m => `<div class="person"><span class="avatar">${initials(m.name)}</span><div class="grow"><b>${esc(m.name)}</b><div class="small muted">${esc(m.relation)} · ${esc(m.contact || '')} · ${m.role}${m.expires ? ` until ${fmt(m.expires)}` : ''} · invited by ${esc(who(m.grantedBy))}</div></div>
        ${canShare() ? `<div class="row"><button class="btn sm ghost" data-act="copy" data-v="https://caretrail.app/join/${m.id}">Copy link</button><button class="btn sm danger" data-act="remove-access" data-id="${m.id}">Cancel</button></div>` : ''}</div>`).join('')}</section>` : ''}
      ${canShare() ? `${section('plus', 'Invite someone')}<form class="card" data-form="invite"><div class="form-grid">
        ${field('Name *', 'name', '', 'text', '', 'required placeholder="e.g. Emma Thompson"')}
        <div><label>Relationship<select name="relation">${opts(['Son', 'Daughter', 'Spouse', 'Sibling', 'Grandchild', 'Friend', 'Carer', 'Doctor', 'Other'])}</select></label></div>
        ${field('Email or phone', 'contact', '', 'text', 'full', 'placeholder="Where to send the invite link"')}</div>
        <label>What can they do?</label><div class="seg">${['View only', 'Can add', 'Full access'].map((k, i) => `<label><input type="radio" name="role" value="${k}" ${i ? '' : 'checked'}><span>${k}</span></label>`).join('')}</div>
        <p class="small muted">View only: read the timeline. Can add: also add visits, updates and documents. Full access: also manage who has access.</p>
        <div class="form-grid"><div><label>Access ends<select name="ends">${opts([['', 'Never (until removed)'], ['7', 'In 7 days'], ['30', 'In 30 days'], ['90', 'In 90 days']])}</select></label></div></div>
        <div class="row form-actions"><button class="btn">Create invite link</button><span class="small muted">Demo: no email or SMS is sent.</span></div><div id="invite"></div></form>`
      : `<p class="muted">Only ${esc(first)}, or someone she gives full access, can change who sees the timeline.</p>`}
      ${section('clock', 'Recent activity')}<section class="card">${S.activity.slice(0, 10).map(a => `<div class="person"><span class="avatar">${initials(find('members', a.by)?.name || '?')}</span><div><b>${esc(who(a.by))}</b> ${esc(a.text)}<div class="small muted">${fmt(a.at)}</div></div></div>`).join('')}</section></div></div>`;
  },

  profile(mode) {
    const p = S.parent, flags = computeFlags();
    if (mode === 'edit') return `${back('#/profile', 'Cancel')}<h1>Edit profile</h1><form class="card" data-form="profile"><div class="form-grid">
      ${field('Full name *', 'fullName', p.fullName, 'text', '', 'required')}${field('Age', 'age', p.age, 'number')}${field('City', 'city', p.city)}${field('Blood group', 'bloodGroup', p.bloodGroup)}
      ${field('Conditions (separate with commas)', 'conditions', p.conditions.join(', '), 'text', 'full')}${field('Allergies (separate with commas)', 'allergies', p.allergies.join(', '), 'text', 'full')}
      ${field('Emergency contact name', 'ecName', p.emergencyContact.name)}${field('Emergency contact phone', 'ecPhone', p.emergencyContact.phone, 'tel')}
      ${field('Relation', 'ecRelation', p.emergencyContact.relation)}${field('Primary care doctor', 'primaryDoctor', p.primaryDoctor)}</div>
      <div class="row form-actions"><button class="btn">Save profile</button><a class="btn ghost" href="#/profile">Cancel</a></div></form>`;
    return `${back('#/', 'Timeline')}<div class="between"><h1>${esc(p.fullName)}</h1>${canEdit() ? '<a class="btn sm ghost" href="#/profile/edit">Edit profile</a>' : ''}</div>
    <section class="card stats"><span><b>${S.visits.length}</b><span>visits</span></span><a href="#/docs"><b>${S.documents.length}</b><span>documents</span></a><a href="#/meds"><b>${activeMeds().length}</b><span>active medicines</span></a><a href="#/flags"><b>${flags.length}</b><span>need attention</span></a></section>
    <section class="card">${profileKV()}</section>`;
  }
};

function profileKV() {
  const p = S.parent, e = p.emergencyContact;
  return `<dl class="kv"><dt>Age / DOB</dt><dd>${p.age} · ${fmt(p.dob)}</dd><dt>City</dt><dd>${esc(p.city)}</dd><dt>Blood group</dt><dd>${esc(p.bloodGroup)}</dd>
    <dt>Conditions</dt><dd>${esc(p.conditions.join(', '))}</dd><dt>Allergies</dt><dd><b>${esc(p.allergies.join(', ') || 'None known')}</b></dd>
    <dt>Emergency contact</dt><dd>${esc(e.name)} (${esc(e.relation)}) · ${esc(e.phone)}</dd><dt>Primary care</dt><dd>${esc(p.primaryDoctor)}</dd><dt>Coverage</dt><dd>${esc(p.coverage || '')}</dd></dl>`;
}

const STATUS = [['Scheduled', 'Upcoming'], ['Completed', 'It happened'], ['Cancelled', 'Cancelled']];
function visitForm(v) {
  const isNew = !v; v = v || { date: DEMO_TODAY, status: 'Completed', questions: [] };
  const doctors = [...new Map(S.visits.map(x => [x.doctorName, x])).values()];
  return `${back(isNew ? '#/' : '#/visit/' + v.id, 'Cancel')}<h1>${isNew ? 'Add visit' : 'Edit visit'}</h1>
  <p class="muted">Only the doctor and date are required. You can fill in the rest later.</p>
  <form class="card" data-form="visit" data-id="${v.id || ''}">
    <label>Has this visit happened?</label><div class="seg" role="radiogroup">${STATUS.map(([val, t]) => `<label><input type="radio" name="status" value="${val}" ${v.status === val ? 'checked' : ''} data-change="status"><span>${t}</span></label>`).join('')}</div>
    <div class="form-grid">
    ${field('Doctor *', 'doctorName', v.doctorName, 'text', '', 'required list="doctors" placeholder="e.g. Dr. James Chen" data-change="doctor-pick"')}${field('Date *', 'date', v.date, 'date', '', 'required')}
    <datalist id="doctors">${doctors.map(x => `<option value="${esc(x.doctorName)}">${esc(x.specialty)}</option>`).join('')}</datalist>
    ${field('Specialty', 'specialty', v.specialty, 'text', '', 'placeholder="e.g. Cardiology"')}${field('Clinic / hospital', 'clinic', v.clinic)}
    ${field('Reason for visit', 'purpose', v.purpose, 'text', 'full', 'placeholder="e.g. Follow-up on blood pressure"')}
    ${field('Questions to ask the doctor (one per line)', 'questions', v.questions.join('\n'), 'textarea', 'full', 'placeholder="Is the new dose working?"')}</div>
    <fieldset id="after" ${v.status === 'Completed' ? '' : 'hidden'}><legend>What happened at the visit</legend><div class="form-grid">
    ${field("Doctor's comments", 'doctorComments', v.doctorComments, 'textarea', 'full', 'placeholder="What did the doctor say? Tip: add a voice note after saving and AI will write this for you."')}${field('Outcome in one line', 'outcome', v.outcome, 'text', 'full')}
    ${field('Next steps', 'nextSteps', v.nextSteps, 'text', 'full')}${field('Follow-up date', 'followUpDate', v.followUpDate, 'date')}</div>
    ${isNew ? `<div class="form-grid"><div><label>Medicine changed?<select name="medId"><option value="">No change</option>${opts(activeMeds().map(m => [m.id, `${m.name} ${m.dose}`]))}</select></label></div>
      ${field('New dose', 'newDose', '', 'text', '', 'placeholder="e.g. 10mg"')}${field('Why it changed', 'reason', '', 'text', 'full')}</div>` : ''}</fieldset>
    <div class="row form-actions"><button class="btn">${isNew ? 'Save visit' : 'Save changes'}</button><a class="btn ghost" href="${isNew ? '#/' : '#/visit/' + v.id}">Cancel</a></div></form>`;
}
function voiceForm(v) {
  return `<form data-form="voice" data-visit="${v.id}">
    <ol class="steps compact"><li>Record the doctor (ask permission first) or upload a recording.</li><li>AI writes the takeaways and suggests updates: doses, follow-up date, notes.</li><li>Check, untick anything wrong, then save.</li></ol>
    <div class="row"><button type="button" class="btn" data-act="record">${icon('mic')} Record</button><span class="small muted">or</span>
      <label class="btn ghost filebtn">Upload audio<input type="file" name="file" accept="audio/*,.m4a,.mp3,.wav,.webm" data-change="audio-file" hidden></label></div>
    <input type="hidden" name="recorded"><input type="hidden" name="ai">
    <div class="ai-status small muted" aria-live="polite">No audio yet.</div>
    ${field('Title', 'title', `${v.doctorName} — ${fmt(v.date)}`)}
    ${field('What changed', 'changed')}${field('What to do next', 'next')}${field('What to watch for', 'watch')}
    <div class="voice-review"></div>
    ${field('Transcript', 'transcript', '', 'textarea', '', 'rows="5"')}
    <div class="row form-actions"><button class="btn save">Save voice note</button><button type="button" class="btn ghost" data-act="ai">${icon('spark')} Transcribe again</button></div></form>`;
}
function docForm(visitId) {
  return `<form data-form="doc" data-visit="${visitId}"><div class="form-grid">
    <div class="full"><label>File (photo or PDF) *<input type="file" name="file" accept="image/*,application/pdf" required data-change="doc-file"></label>
    <div class="ai-status small muted" aria-live="polite">${icon('spark')} AI will read it: results, a summary and how it compares with last time.</div><div class="doc-review"></div></div>
    <div><label>Type<select name="type">${opts(['Lab report', 'Prescription', 'Discharge summary', 'Imaging', 'Other'])}</select></label></div>${field('Date', 'date', DEMO_TODAY, 'date')}
    ${field('Title', 'title', '', 'text', 'full', 'placeholder="e.g. Blood test — Quest"')}</div>
    <div class="row form-actions"><button class="btn">Upload</button></div></form>`;
}
function packetDoc(p) {
  const P = S.parent, inR = d => d >= p.from && d <= p.to, visits = S.visits.filter(v => inR(v.date) && v.status === 'Completed').sort((a, b) => a.date.localeCompare(b.date));
  const docs = S.documents.filter(d => inR(d.date) && ['Lab report', 'Prescription', 'Imaging'].includes(d.type)), flags = computeFlags();
  const take = n => [['What changed', n.takeaways.changed], ['What to do next', n.takeaways.next], ['What to watch for', n.takeaways.watch]].map(([k, v]) => `<div class="take"><b>${k}</b>${esc(v)}</div>`).join('');
  return `<article class="packet"><div class="between"><div><div class="small muted">CareTrail second-opinion packet · ${fmt(p.from)} – ${fmt(p.to)}</div><h1>${esc(P.fullName)}</h1></div><div class="small muted">Prepared by ${esc(find('members', p.by)?.name)} · ${fmt(p.at)}</div></div>
  <h2>1. Patient summary</h2>${profileKV()}
  <h2>2. Active medicines</h2><table><tr><th>Medicine</th><th>Dose</th><th>Frequency</th><th>Since</th><th>Purpose</th></tr>${activeMeds().map(m => `<tr><td>${esc(m.name)}</td><td>${esc(m.dose)}</td><td>${esc(m.frequency)}</td><td>${fmt(m.startDate)}</td><td>${esc(m.purpose)}</td></tr>`).join('')}</table>
  <h2>3. Timeline digest</h2><table><tr><th>Date</th><th>Doctor</th><th>Specialty</th><th>Outcome</th></tr>${visits.map(v => `<tr><td>${fmt(v.date)}</td><td>${esc(v.doctorName)}</td><td>${esc(v.specialty)}</td><td>${esc(v.outcome)}</td></tr>`).join('')}</table>
  <h2>4. Visit summaries</h2>${visits.map(v => `<h3 style="margin-top:14px">${fmt(v.date)} — ${esc(v.doctorName)} (${esc(v.specialty)})</h3><p>${esc(v.doctorComments)}</p>${notesOf(v.id).filter(n => n.takeaways).map(take).join('')}`).join('')}
  <h2>5. Key documents</h2><table><tr><th>Date</th><th>Type</th><th>Title</th><th>Source</th></tr>${docs.map(d => `<tr><td>${fmt(d.date)}</td><td>${esc(d.type)}</td><td><a href="#/doc/${d.id}">${esc(d.title)}</a>${d.results ? `<div class="small muted">${d.results.filter(r => r.flag).map(r => `${esc(r.test)} ${esc(r.value)} (${r.flag})`).join(', ')}</div>` : ''}</td><td>${esc(d.source || '')}</td></tr>`).join('')}</table>
  <h2>6. Open flags</h2>${flags.length ? `<table>${flags.map(f => `<tr><td>${pill(f.severity, f.severity)}</td><td><b>${esc(f.title)}</b><div class="small muted">${esc(f.why)}</div></td></tr>`).join('')}</table>` : '<p>None.</p>'}
  <p class="small muted" style="margin-top:24px">Family-entered record shared with consent. Not a medical record from a provider. Demo data — fictional patient.</p></article>`;
}
const notFound = () => `<div class="empty">That item no longer exists. <a href="#/">Back to timeline</a></div>`;

/* ---------- router ---------- */
const TAB_OF = { visit: '', add: '', edit: '', flags: '', profile: '', doc: 'docs', family: 'sharing' };
views.family = views.sharing;
function render() {
  const [name = '', id] = location.hash.replace(/^#\/?/, '').split('/');
  const view = views[name] || views[''];
  document.getElementById('app').innerHTML = view(id);
  const tab = name in TAB_OF ? TAB_OF[name] : name;
  document.querySelectorAll('#tabs a, #topnav a').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.getElementById('fab').style.display = canEdit() && !['add', 'edit', 'packet'].includes(name) ? '' : 'none';
  document.getElementById('me').innerHTML = `<span class="avatar">${initials(me().name)}</span><span>${esc(me().name.split(' ')[0])} · ${me().role}</span>`;
}
const TABS = [['', 'clock', 'Timeline'], ['meds', 'med', 'Medicines'], ['docs', 'doc', 'Documents'], ['packet', 'packet', 'For doctors'], ['sharing', 'family', 'Sharing']];
document.getElementById('tabs').innerHTML = document.getElementById('topnav').innerHTML = TABS.map(([t, ic, l]) => `<a href="#/${t}" data-tab="${t}">${icon(ic)}<span>${l}</span></a>`).join('');
document.getElementById('fab').innerHTML = `${icon('plus')} Add visit`;
document.getElementById('help').innerHTML = `${icon('help')} <span>How it works</span>`;
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ---------- voice notes: record + AI ---------- */
let rec = null;
async function toggleRecord(btn) {
  if (rec) return rec.stop();
  const form = btn.closest('form'), status = form.querySelector('.ai-status');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType }); rec = null;
      form.recorded.value = await readFile(blob);
      btn.innerHTML = `${icon('mic')} Record again`; btn.classList.remove('danger');
      aiTranscribe(form);
    };
    rec.start(); btn.innerHTML = '■ Stop recording'; btn.classList.add('danger'); status.className = 'ai-status small working'; status.textContent = 'Recording… tap Stop when the doctor is done.';
  } catch (e) { toast('Microphone not available. Upload an audio file instead.'); }
}
async function postJSON(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'AI isn\'t available here (it runs on the deployed site).');
  return data;
}
const aiStatus = (form, cls, msg) => { const st = form.querySelector('.ai-status'); st.className = 'ai-status small ' + cls; st.innerHTML = (cls === 'working' ? '<span class="spinner"></span>' : '') + esc(msg); };
const busy = (form, on) => form.querySelectorAll('button').forEach(b => (b.disabled = on));
const flagKeys = () => computeFlags().map(f => f.key);
const flagNews = f0 => { const n = computeFlags().filter(f => !f0.includes(f.key)).length; return n ? ` · ${plural(n, 'new item')} need${n === 1 ? 's' : ''} attention` : ''; };
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
const matchMed = name => { const n = norm(name); return S.medications.find(m => { const k = norm(m.name.split(/[ (+]/)[0]); return n.includes(k) || k.includes(n); }); };

// AI output → concrete, reviewable record changes (nothing applies until a person saves).
function suggestionsFor(data, v) {
  const out = [], VF = { doctorComments: "Doctor's comments", outcome: 'Outcome', nextSteps: 'Next steps', followUpDate: 'Follow-up date' };
  Object.entries(VF).forEach(([k, label]) => { const to = data.visit?.[k]; if (to && to !== v[k]) out.push({ kind: 'visit', field: k, label, from: k === 'followUpDate' ? fmt(v[k]) : v[k], to, show: k === 'followUpDate' ? fmt(to) : to }); });
  (data.medChanges || []).forEach(c => {
    const m = matchMed(c.name), ch = String(c.change || '').toLowerCase();
    if (ch.startsWith('stop')) { if (m && m.status !== 'Stopped') out.push({ kind: 'med', op: 'stop', medId: m.id, label: `Stop ${m.name}`, from: m.dose, show: 'Stopped', reason: c.reason }); }
    else if (m && c.newDose && norm(c.newDose) !== norm(m.dose)) out.push({ kind: 'med', op: 'dose', medId: m.id, label: `${m.name} dose`, from: m.dose, to: c.newDose, show: [c.newDose, c.frequency].filter(Boolean).join(', '), reason: c.reason });
    else if (!m && ch.startsWith('start')) out.push({ kind: 'med', op: 'start', name: c.name, label: `New medicine: ${c.name}`, to: c.newDose || '', frequency: c.frequency, show: [c.newDose, c.frequency].filter(Boolean).join(', ') || 'Started', reason: c.reason });
  });
  return out;
}
function applySuggestion(s, v) {
  if (s.kind === 'visit') return (v[s.field] = s.to);
  const reason = s.reason || 'Changed at visit';
  if (s.op === 'start') {
    const m = { id: uid('m'), name: s.name, dose: s.to, frequency: s.frequency || 'As prescribed', perDay: 0, purpose: s.reason || 'Prescribed at visit', status: 'Active', startDate: v.date, prescribedBy: v.doctorName, visitId: v.id, tabletsRemaining: 0 };
    S.medications.push(m);
    return S.medChanges.push({ id: uid('c'), medicationId: m.id, visitId: v.id, kind: 'Started', oldDose: '', newDose: s.to || 'Started', date: v.date, reason });
  }
  const m = find('medications', s.medId), stop = s.op === 'stop';
  S.medChanges.push({ id: uid('c'), medicationId: m.id, visitId: v.id, kind: stop ? 'Stopped' : 'Dose changed', oldDose: m.dose, newDose: stop ? `Stopped ${fmt(v.date)}` : s.to, date: v.date, reason });
  Object.assign(m, stop ? { status: 'Stopped', stopDate: v.date, stopReason: reason } : { dose: s.to, status: 'Changed', visitId: v.id });
}
const reviewList = sugs => `<div class="review"><h4>${icon('spark')} ${sugs.length ? `AI suggests ${plural(sugs.length, 'update')} to the record` : 'No changes to the record detected'}</h4>
  ${sugs.length ? `<p class="small muted">Untick anything that's wrong. Nothing changes until you save.</p>${sugs.map((x, i) => `<label class="sug"><input type="checkbox" name="sug" value="${i}" checked data-change="sug"><span><b>${esc(x.label)}</b>
  <span class="small">${x.from ? `<s>${esc(x.from)}</s> → ` : ''}${esc(x.show)}</span>${x.reason ? `<span class="small muted">${esc(x.reason)}</span>` : ''}</span></label>`).join('')}` : ''}</div>`;
function saveLabel(form) { const n = form.querySelectorAll('[name=sug]:checked').length; form.querySelector('.save').textContent = `Save voice note${n ? ` + apply ${plural(n, 'update')}` : ''}`; }

async function aiTranscribe(form) {
  const file = form.file.files[0], audio = form.recorded.value || (file ? await readFile(file) : '');
  if (!audio) return aiStatus(form, 'err', 'Record or upload audio first.');
  if (audio.length > 4.3e6) return aiStatus(form, 'err', 'This recording is too long for AI (about 3 minutes max). Type the takeaways instead.');
  const v = find('visits', form.dataset.visit), mime = audio.slice(5, audio.indexOf(';'));
  aiStatus(form, 'working', 'AI is listening and writing the notes… about 10–30 seconds.'); busy(form, true);
  try {
    const data = await postJSON('api/transcribe', { audio, filename: file?.name || `recording.${/mp4|m4a/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm'}`,
      context: { doctor: v.doctorName, specialty: v.specialty, date: v.date, today: DEMO_TODAY, medications: S.medications.map(({ name, dose, frequency, status }) => ({ name, dose, frequency, status })), doctors: [...new Set(S.visits.map(x => x.doctorName))] } });
    form.transcript.value = data.transcript || '';
    ['changed', 'next', 'watch'].forEach(k => (form[k].value = data.takeaways?.[k] || ''));
    form.ai.value = '1';
    form._sugs = suggestionsFor(data, v);
    form.querySelector('.voice-review').innerHTML = reviewList(form._sugs);
    saveLabel(form);
    aiStatus(form, 'ok', `Done. Check the takeaways${form._sugs.length ? ' and suggested updates' : ''}, fix anything wrong, then save.`);
  } catch (e) { aiStatus(form, 'err', `${e.message} You can type the takeaways yourself.`); }
  finally { busy(form, false); }
}
async function aiReadDoc(form) {
  const file = form.file.files[0], el = form.elements;
  form._ai = null; form.querySelector('.doc-review').innerHTML = '';
  form._file = file.type.startsWith('image/') ? await compressImage(file) : await readFile(file);
  if (form._file.length > 4.3e6) return aiStatus(form, 'err', 'File too large for AI (about 3 MB max). You can still save it.');
  aiStatus(form, 'working', 'AI is reading the document…'); busy(form, true);
  try {
    const labs = S.documents.filter(d => d.results);
    const r = await postJSON('api/document', { file: form._file, filename: file.name, context: {
      knownTests: [...new Set(labs.flatMap(d => d.results.map(x => x.test)))], medications: activeMeds().map(m => m.name),
      priorResults: labs.flatMap(d => d.results.map(x => ({ test: x.test, value: x.value, date: d.date }))) } });
    form._ai = r;
    el.type.value = r.type; if (r.title) el.title.value = r.title; if (r.date) el.date.value = r.date;
    form.querySelector('.doc-review').innerHTML = aiDocPanel({ ...r, id: 'preview', date: el.date.value });
    const abn = r.results.filter(x => x.flag).length;
    aiStatus(form, 'ok', `Done. ${r.results.length ? `${plural(r.results.length, 'result')} found${abn ? `, ${abn} outside range` : ''}` : r.items.length ? plural(r.items.length, 'medicine') + ' found' : 'Details filled in'}. Check, then save.`);
  } catch (e) { aiStatus(form, 'err', `${e.message} You can still save the file.`); }
  finally { busy(form, false); }
}

/* ---------- actions ---------- */
const actions = {
  type: el => { ui.type = el.dataset.v; render(); },
  'clear-filters': () => { Object.assign(ui, { type: 'All', doctor: '', q: '' }); render(); },
  doctype: el => { ui.docType = el.dataset.v; render(); },
  docsort: () => { ui.docSort = ui.docSort === 'desc' ? 'asc' : 'desc'; render(); },
  speed: el => { document.getElementById(el.dataset.id).playbackRate = +el.dataset.v; el.parentElement.querySelectorAll('.speed').forEach(b => b.classList.toggle('on', b === el)); },
  record: el => toggleRecord(el),
  ai: el => aiTranscribe(el.closest('form')),
  print: () => window.print(),
  'dismiss-welcome': () => { localStorage.setItem(WELCOME_KEY, '1'); render(); },
  welcome: () => { localStorage.removeItem(WELCOME_KEY); location.hash = '#/'; render(); scrollTo(0, 0); },
  undo: () => { const t = document.getElementById('toast'); if (!t._undo) return; S = JSON.parse(t._undo); t._undo = null; save(); render(); toast('Undone'); },
  reset: () => { if (confirm('Restore the original demo data? Your additions will be removed.')) { localStorage.removeItem(KEY); S = structuredClone(SEED); location.hash = '#/'; render(); toast('Demo data restored'); } },
  'del-visit': el => {
    const id = el.dataset.id, n = docsOf(id).length + notesOf(id).length, before = snapshot(), v = find('visits', id);
    if (!confirm(`Delete the ${v.doctorName} visit?${n ? ` Its ${plural(n, 'attachment')} will also be removed.` : ''}`)) return;
    ['visits', 'documents', 'voiceNotes', 'medChanges'].forEach(k => S[k] = S[k].filter(x => x.id !== id && x.visitId !== id));
    commit({ text: `deleted ${v.doctorName} visit (${fmt(v.date)})`, hash: '#/', msg: 'Visit deleted', undo: before });
  },
  'flag-done': el => {
    document.getElementById('fa-' + el.dataset.k).innerHTML = `<form data-form="flagdone" data-k="${el.dataset.k}" class="row grow"><input name="note" placeholder="Optional note, e.g. Booked for Jan 20" aria-label="Note" style="flex:1 1 200px"><button class="btn sm">Confirm done</button><button type="button" class="btn sm ghost" data-act="rerender">Cancel</button></form>`;
    document.querySelector(`[data-form=flagdone] input`).focus();
  },
  rerender: () => render(),
  'flag-snooze': el => {
    const f = computeFlags().find(x => x.key === el.dataset.k), before = snapshot();
    S.flagStatus[f.key] = { status: 'Snoozed', title: f.title, until: addDays(DEMO_TODAY, +el.dataset.v), by: S.currentUser, at: DEMO_TODAY };
    commit({ text: `snoozed for ${el.dataset.v} days: ${f.title}`, msg: `Snoozed for ${el.dataset.v} days`, undo: before });
  },
  qty: el => setTablets(el.dataset.id, find('medications', el.dataset.id).tabletsRemaining + +el.dataset.v),
  'remove-access': el => {
    const m = find('members', el.dataset.id), before = snapshot();
    if (!confirm(m.invited ? `Cancel the invite to ${m.name}?` : `Remove ${m.name}'s access? They will no longer see ${owner().name.split(' ')[0]}'s timeline.`)) return;
    S.members = S.members.filter(x => x.id !== m.id);
    commit({ text: m.invited ? `cancelled the invite to ${m.name}` : `removed ${m.name}'s access`, msg: m.invited ? 'Invite cancelled' : `${m.name} no longer has access`, undo: before });
  },
  share: el => { document.getElementById('share').innerHTML = shareBox(`https://caretrail.app/p/${el.dataset.id}`, 'Read-only, no account needed. (Demo: link is simulated.)'); },
  copy: el => { navigator.clipboard?.writeText(el.dataset.v); toast('Link copied'); }
};
const shareBox = (link, note) => `<div class="card"><div class="row"><input readonly value="${link}" style="flex:1" aria-label="Link"><button class="btn sm" data-act="copy" data-v="${link}">Copy</button></div><p class="small muted">${note}</p></div>`;
function setTablets(id, n) {
  const m = find('medications', id), before = snapshot();
  m.tabletsRemaining = Math.max(0, n);
  commit({ text: `updated ${m.name} tablet count to ${m.tabletsRemaining}`, msg: `${m.name}: ${m.tabletsRemaining} tablets saved`, undo: before });
}

/* ---------- forms ---------- */
const forms = {
  note(fd) { const kind = fd.get('kind') || 'Other'; S.notes.push({ id: uid('t'), kind, date: DEMO_TODAY, text: fd.get('text'), createdBy: S.currentUser }); commit({ text: `added an update (${kind.toLowerCase()})`, msg: 'Update saved — everyone with access can see it' }); },
  visit(fd, form) {
    const id = form.dataset.id, get = k => (fd.get(k) || '').trim(), happened = get('status') === 'Completed';
    const data = { date: get('date'), status: get('status'), doctorName: get('doctorName'), specialty: get('specialty') || 'General', clinic: get('clinic'), purpose: get('purpose'),
      questions: get('questions').split('\n').map(s => s.trim()).filter(Boolean),
      doctorComments: happened ? get('doctorComments') : '', outcome: happened ? get('outcome') : '', nextSteps: happened ? get('nextSteps') : '', followUpDate: happened ? get('followUpDate') : '' };
    if (id) { Object.assign(find('visits', id), data); return commit({ text: `edited ${data.doctorName} visit`, hash: `#/visit/${id}`, msg: 'Changes saved' }); }
    const v = { id: uid('v'), ...data, createdBy: S.currentUser, createdAt: nowStamp() };
    S.visits.push(v);
    const m = happened && find('medications', get('medId'));
    if (m && get('newDose')) applySuggestion({ kind: 'med', op: 'dose', medId: m.id, to: get('newDose'), reason: get('reason') }, v);
    commit({ text: `recorded ${v.doctorName} (${v.specialty}) visit`, hash: `#/visit/${v.id}`, msg: happened ? 'Visit saved. Next: add the doctor\'s voice note below.' : 'Upcoming visit saved' });
  },
  async voice(fd, form) {
    const file = fd.get('file'), audioUrl = fd.get('recorded') || (file && file.size ? await readFile(file) : '');
    if (!audioUrl && !fd.get('transcript')) return toast('Record or upload the audio first.');
    const before = snapshot(), f0 = flagKeys(), v = find('visits', form.dataset.visit), picked = fd.getAll('sug').map(i => (form._sugs || [])[+i]).filter(Boolean);
    picked.forEach(s => applySuggestion(s, v));
    const t = { changed: fd.get('changed'), next: fd.get('next'), watch: fd.get('watch') };
    S.voiceNotes.push({ id: uid('n'), visitId: v.id, title: fd.get('title'), audioUrl, transcript: fd.get('transcript'), takeaways: Object.values(t).some(Boolean) ? t : null, ai: fd.get('ai') === '1', recordedBy: S.currentUser, recordedAt: nowStamp() });
    commit({ text: `added a voice note to ${v.doctorName} visit${picked.length ? ` and applied ${plural(picked.length, 'update')}` : ''}`, msg: `Voice note saved${picked.length ? ` · ${plural(picked.length, 'update')} applied` : ''}${flagNews(f0)}`, undo: before });
  },
  async doc(fd, form) {
    const file = fd.get('file'), fileUrl = form._file || (file.type.startsWith('image/') ? await compressImage(file) : await readFile(file)), ai = form._ai || {};
    const before = snapshot(), f0 = flagKeys(), title = fd.get('title') || ai.title || file.name, abn = (ai.results || []).filter(r => r.flag).length;
    S.documents.push({ id: uid('d'), visitId: form.dataset.visit || null, type: fd.get('type'), title, date: fd.get('date'), fileUrl, source: ai.source || 'Uploaded by family',
      ...(ai.results?.length && { results: ai.results }), ...(ai.items?.length && { items: ai.items }), ...(ai.summary && { summary: ai.summary, ask: ai.ask }), ai: !!form._ai, uploadedBy: S.currentUser, uploadedAt: nowStamp() });
    commit({ text: `uploaded ${fd.get('type').toLowerCase()}: ${title}`, msg: `Document saved${abn ? ` · ${plural(abn, 'result')} outside range` : ''}${flagNews(f0)}`, undo: before });
  },
  invite(fd, form) {
    const m = { id: uid('u'), name: fd.get('name').trim(), relation: fd.get('relation'), contact: fd.get('contact').trim(), city: '', role: fd.get('role'), joined: DEMO_TODAY, grantedBy: S.currentUser, invited: true, ...(fd.get('ends') && { expires: addDays(DEMO_TODAY, +fd.get('ends')) }) };
    S.members.push(m);
    commit({ text: `invited ${m.name} (${m.relation.toLowerCase()}) — ${m.role.toLowerCase()}`, msg: `Invite link for ${m.name} is ready — copy it below` });
    document.getElementById('invite')?.remove();
    const box = document.createElement('div'); box.innerHTML = shareBox(`https://caretrail.app/join/${m.id}`, `Send this to ${m.name}. It works once. ${m.role}${m.expires ? `, until ${fmt(m.expires)}` : ''}. Demo: link is simulated.`);
    document.querySelector('[data-form=invite]').before(box.firstElementChild);
  },
  flagdone(fd, form) {
    const f = computeFlags().find(x => x.key === form.dataset.k), before = snapshot();
    S.flagStatus[f.key] = { status: 'Done', title: f.title, severity: f.severity, note: fd.get('note'), by: S.currentUser, at: DEMO_TODAY };
    commit({ text: `resolved: ${f.title}`, msg: 'Marked done', undo: before });
  },
  packet(fd) {
    const from = fd.get('from'), to = fd.get('to'), inR = d => d >= from && d <= to;
    if (from > to) return toast('"From" must be before "To".');
    const p = { id: uid('p'), by: S.currentUser, at: DEMO_TODAY, from, to, visits: S.visits.filter(v => inR(v.date)).length, docs: S.documents.filter(d => inR(d.date)).length };
    S.packets.unshift(p); commit({ text: 'created a second-opinion packet', hash: `#/packet/${p.id}`, msg: 'Packet ready — print it or share a link' });
  },
  profile(fd) {
    const g = k => fd.get(k).trim(), list = k => g(k).split(',').map(s => s.trim()).filter(Boolean);
    Object.assign(S.parent, { fullName: g('fullName'), age: +g('age'), city: g('city'), bloodGroup: g('bloodGroup'), conditions: list('conditions'), allergies: list('allergies'), primaryDoctor: g('primaryDoctor'), emergencyContact: { name: g('ecName'), phone: g('ecPhone'), relation: g('ecRelation') } });
    commit({ text: 'updated the parent profile', hash: '#/profile', msg: 'Profile saved' });
  }
};

/* ---------- event wiring ---------- */
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) { e.preventDefault(); actions[el.dataset.act](el); } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); forms[f.dataset.form](new FormData(f), f); } });
document.addEventListener('input', e => { if (e.target.dataset.input === 'q') { ui.q = e.target.value; document.getElementById('feed').innerHTML = feed(); } });
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.change;
  if (k === 'doctor') { ui.doctor = el.value; document.getElementById('feed').innerHTML = feed(); }
  if (k === 'user') { S.currentUser = el.value; commit({ msg: `Now viewing as ${me().name} (${me().role})` }); }
  if (k === 'role') { const m = find('members', el.dataset.id), before = snapshot(); m.role = el.value; commit({ text: `changed ${m.name}'s access to ${m.role.toLowerCase()}`, msg: `${m.name}: ${m.role}`, undo: before }); }
  if (k === 'tablets') setTablets(el.dataset.id, +el.value);
  if (k === 'status') document.getElementById('after').hidden = el.value !== 'Completed';
  if (k === 'audio-file' && el.files[0]) { el.form.recorded.value = ''; aiTranscribe(el.form); }
  if (k === 'doc-file' && el.files[0]) aiReadDoc(el.form);
  if (k === 'sug') saveLabel(el.form);
  if (k === 'doctor-pick') { // recognition over recall: known doctor fills specialty + clinic
    const known = S.visits.find(v => v.doctorName === el.value), f = el.form;
    if (known) { if (!f.specialty.value) f.specialty.value = known.specialty; if (!f.clinic.value) f.clinic.value = known.clinic; }
  }
});

render();
