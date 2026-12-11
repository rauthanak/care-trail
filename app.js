// CareTrail — single-file app: state + router + views. Data is fictional demo data (seed.js).
const KEY = 'caretrail-v1';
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
function log(text) { S.activity.unshift({ at: nowStamp(), by: S.currentUser, text }); }
function commit(text, hash) { if (text) log(text); save(); hash && location.hash !== hash ? (location.hash = hash) : render(); }

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const D = d => new Date(String(d).slice(0, 10) + 'T00:00');
const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const fmt = d => d ? D(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const monthOf = d => D(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const daysUntil = d => Math.round((D(d) - D(DEMO_TODAY)) / 864e5);
const addDays = (d, n) => { const x = D(d); x.setDate(x.getDate() + n); return iso(x); };
const nowStamp = () => DEMO_TODAY + 'T' + new Date().toTimeString().slice(0, 5);
const uid = p => p + Date.now().toString(36);
const find = (list, id) => S[list].find(x => x.id === id);
const who = id => find('members', id)?.name.split(' ')[0] || 'Someone';
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
const me = () => find('members', S.currentUser);
const canEdit = () => me().role !== 'Viewer';
const activeMeds = () => S.medications.filter(m => m.status !== 'Stopped');
const docsOf = vid => S.documents.filter(d => d.visitId === vid);
const notesOf = vid => S.voiceNotes.filter(n => n.visitId === vid);
const pill = (cls, text) => `<span class="pill ${cls}">${esc(text)}</span>`;
const opts = (list, sel) => list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`; }).join('');
const field = (label, name, val = '', type = 'text', cls = '') => `<div class="${cls}"><label>${label}</label>${type === 'textarea' ? `<textarea name="${name}">${esc(val)}</textarea>` : `<input type="${type}" name="${name}" value="${esc(val)}">`}</div>`;
const visitLink = v => v ? `<a href="#/visit/${v.id}">${esc(v.doctorName)} · ${fmt(v.date)}</a>` : '<span class="muted">—</span>';
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600); }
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

/* ---------- flags (computed from the record, §7.6) ---------- */
const SEV = { High: 0, Medium: 1, Low: 2 };
function computeFlags() {
  const f = [];
  S.visits.filter(v => v.status === 'Completed' && v.followUpDate).forEach(v => {
    const booked = S.visits.some(x => x.id !== v.id && x.date > v.date && x.doctorName === v.doctorName && x.status !== 'Cancelled');
    const days = daysUntil(v.followUpDate);
    if (booked || days > 60) return;
    f.push(days < 0
      ? { key: 'fu-' + v.id, severity: 'High', title: `Follow-up with ${v.doctorName} overdue since ${fmt(v.followUpDate)}`, why: `${v.specialty} asked to see her again; no follow-up visit is recorded.`, action: 'Book the follow-up and add it as a scheduled visit.', href: `#/visit/${v.id}` }
      : { key: 'fu-' + v.id, severity: 'High', title: `${v.specialty} follow-up due ${fmt(v.followUpDate)} — not booked`, why: `${v.doctorName} asked to see her in ${days} days; no appointment is recorded yet.`, action: 'Call the office to book, then add it as a scheduled visit.', href: `#/visit/${v.id}` });
  });
  S.medications.filter(m => m.status !== 'Stopped' && m.perDay > 0).forEach(m => {
    const days = Math.floor(m.tabletsRemaining / m.perDay);
    if (days <= 7) f.push({ key: `refill-${m.id}-${m.tabletsRemaining}`, severity: 'Medium', title: `${m.name} refill: ~${days} days left`, why: `${m.tabletsRemaining} tablets remaining at ${m.perDay}/day. Running out of ${m.purpose.toLowerCase()} medicine is risky.`, action: 'Pick up the refill at the pharmacy, then update the tablet count.', href: '#/meds' });
  });
  const labs = S.documents.filter(d => d.results).sort((a, b) => a.date.localeCompare(b.date));
  [...new Set(labs.flatMap(d => d.results.map(r => r.test)))].forEach(test => {
    const hits = labs.map(d => ({ d, r: d.results.find(r => r.test === test) })).filter(x => x.r).slice(-2);
    if (hits.length === 2 && hits.every(x => x.r.flag)) f.push({ key: `trend-${test}-${hits[1].d.id}`, severity: 'Medium', title: `${test} abnormal twice: ${hits[0].r.value} → ${hits[1].r.value}`, why: `Flagged in both ${fmt(hits[0].d.date)} and ${fmt(hits[1].d.date)} reports.`, action: 'Raise it at the next visit; ask when to recheck.', href: `#/doc/${hits[1].d.id}` });
  });
  S.visits.filter(v => v.status === 'Completed' && !v.doctorComments && !v.outcome).forEach(v =>
    f.push({ key: 'nosum-' + v.id, severity: 'Low', title: `${v.doctorName} visit (${fmt(v.date)}) has no summary`, why: 'Without the doctor\'s comments, the family can\'t see what was decided.', action: 'Add the doctor\'s comments or a voice note.', href: `#/visit/${v.id}` }));
  const last = S.visits.filter(v => v.status === 'Completed').map(v => v.date).sort().pop();
  if (S.parent.conditions.length && (!last || daysUntil(last) < -90)) f.push({ key: 'novisit-' + (last || 'none'), severity: 'Low', title: 'No visit in over 90 days', why: 'She has chronic conditions that need regular review.', action: 'Schedule a primary care check-in.', href: '#/add' });
  return f.filter(x => { const s = S.flagStatus[x.key]; return !s || (s.status === 'Snoozed' && s.until <= DEMO_TODAY); })
    .sort((a, b) => SEV[a.severity] - SEV[b.severity]);
}

/* ---------- timeline events ---------- */
const TYPES = { visit: 'Visit', lab: 'Lab', doc: 'Document', med: 'Medication', note: 'Note' };
const FILTERS = { All: null, Visits: ['visit'], 'Labs & reports': ['lab', 'doc'], Medications: ['med'], Notes: ['note'] };
function events() {
  const ev = [];
  S.visits.forEach(v => ev.push({ type: v.specialty === 'Lab draw' ? 'lab' : 'visit', date: v.date, title: `${v.doctorName} · ${v.specialty}`, sum: v.status === 'Completed' ? (v.outcome || v.purpose) : v.purpose, status: v.status, by: v.createdBy, href: `#/visit/${v.id}`, doctor: v.doctorName, text: [v.purpose, v.clinic, v.doctorComments, v.nextSteps, ...notesOf(v.id).map(n => n.transcript)].join(' ') }));
  S.documents.forEach(d => { const v = find('visits', d.visitId); ev.push({ type: 'doc', date: d.date, title: `${d.type}: ${d.title}`, sum: v ? `Attached to ${v.doctorName} visit` : (d.source || 'Uploaded to timeline'), by: d.uploadedBy, href: `#/doc/${d.id}`, doctor: v?.doctorName, text: [d.source, ...(d.results || []).map(r => r.test), ...(d.items || []), d.findings].join(' ') }); });
  S.medChanges.forEach(c => { const m = find('medications', c.medicationId), v = find('visits', c.visitId); ev.push({ type: 'med', date: c.date, title: `${m.name}: ${c.kind.toLowerCase()}`, sum: `${c.oldDose ? c.oldDose + ' → ' : ''}${c.newDose} — ${c.reason}`, by: v?.createdBy, href: '#/meds', doctor: v?.doctorName, text: m.purpose }); });
  S.notes.forEach(n => ev.push({ type: 'note', date: n.date, title: 'Family note', sum: n.text, by: n.createdBy, text: '' }));
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}
function entry(e) {
  const tag = e.href ? 'a' : 'div', badge = e.status && e.status !== 'Completed' ? ' ' + pill(e.status === 'Scheduled' ? 'ok' : 'neutral', e.status === 'Scheduled' ? 'Upcoming' : e.status) : '';
  return `<${tag} class="entry t-${e.type}" ${e.href ? `href="${e.href}"` : ''}><span class="dot"></span><div class="entry-body">
    <div class="entry-top"><span class="type">${TYPES[e.type]}${badge}</span><span class="muted">${fmt(e.date)}</span></div>
    <div class="entry-title">${esc(e.title)}</div><div class="entry-sum">${esc(e.sum)}</div>
    ${e.by ? `<div class="by">Added by ${esc(who(e.by))}</div>` : ''}</div></${tag}>`;
}
function feed() {
  const q = ui.q.trim().toLowerCase(), types = FILTERS[ui.type];
  const list = events().filter(e => (!types || types.includes(e.type)) && (!ui.doctor || e.doctor === ui.doctor) && (!q || [e.title, e.sum, e.doctor, e.text].join(' ').toLowerCase().includes(q)));
  if (!list.length) return `<div class="empty">Nothing matches${q ? ` “${esc(ui.q)}”` : ''}.</div>`;
  let cur = '', out = '';
  list.forEach(e => { const m = monthOf(e.date); if (m !== cur) { cur = m; out += `<div class="month">${m}</div>`; } out += entry(e); });
  return out;
}

/* ---------- shared pieces ---------- */
function flagBadges(flags) {
  const c = flags.reduce((a, f) => (a[f.severity] = (a[f.severity] || 0) + 1, a), {});
  return Object.keys(SEV).filter(k => c[k]).map(k => pill(k, `${c[k]} ${k}`)).join(' ') || pill('ok', 'All clear');
}
function flagRow(f, actions) {
  return `<div class="flag-row">${pill(f.severity, f.severity)}<div style="flex:1"><a href="${f.href}"><b>${esc(f.title)}</b></a>
    <div class="small muted">${esc(f.why)}</div><div class="small"><b style="display:inline">Suggested:</b> ${esc(f.action)}</div>
    ${actions && canEdit() ? `<div class="flag-actions"><button class="btn sm" data-act="flag-done" data-k="${f.key}">Mark done</button><button class="btn sm ghost" data-act="flag-snooze" data-k="${f.key}" data-v="7">Snooze 7d</button><button class="btn sm ghost" data-act="flag-snooze" data-k="${f.key}" data-v="30">Snooze 30d</button></div>` : ''}</div></div>`;
}
function docPaper(d) {
  if (d.fileUrl) return d.fileUrl.startsWith('data:image') ? `<div class="paper"><img src="${d.fileUrl}" alt="${esc(d.title)}"></div>` : `<div class="paper"><b>${esc(d.title)}</b><p><a href="${d.fileUrl}" target="_blank" download="${esc(d.title)}.pdf">Open PDF</a></p></div>`;
  const body = d.results ? `<table><tr><th>Test</th><th>Result</th><th>Reference</th><th></th></tr>${d.results.map(r => `<tr><td>${esc(r.test)}</td><td class="${r.flag}">${esc(r.value)}</td><td>${esc(r.range)}</td><td class="${r.flag}">${r.flag}</td></tr>`).join('')}</table>`
    : d.items ? `<p style="font-size:26px;font-family:Georgia">℞</p><ul class="clean">${d.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><p class="small muted">Prescriber: ${esc(d.source)}</p>`
    : `<div class="${/x-ray/i.test(d.title) ? 'film' : 'ecg'}"></div><p><b>Findings:</b> ${esc(d.findings)}</p>`;
  return `<div class="paper ${/x-ray/i.test(d.title) ? 'xray' : ''}"><span class="stamp">DEMO</span><div class="small muted">${esc(d.source)}</div><b>${esc(d.title)}</b>
    <div class="small">Patient: ${esc(S.parent.fullName)} · DOB ${fmt(S.parent.dob)} · ${fmt(d.date)}</div>${body}</div>`;
}
const docCard = d => `<a class="doccard" href="#/doc/${d.id}"><div class="thumb">${docPaper(d)}</div><div class="meta"><b>${esc(d.title)}</b><div class="muted">${esc(d.type)} · ${fmt(d.date)}</div></div></a>`;
function voiceNote(n) {
  const t = n.takeaways || {};
  return `<div class="voice"><div class="between"><h3>${esc(n.title)}</h3><span class="small muted">Recorded by ${esc(who(n.recordedBy))} · ${fmt(n.recordedAt)}</span></div>
    ${n.audioUrl ? `<audio controls preload="metadata" src="${n.audioUrl}" id="a-${n.id}"></audio>
    <div class="row"><button class="btn sm ghost speed on" data-act="speed" data-id="a-${n.id}" data-v="1">1x</button><button class="btn sm ghost speed" data-act="speed" data-id="a-${n.id}" data-v="1.5">1.5x</button><a class="btn sm ghost" href="${n.audioUrl}" download="${esc(n.title)}">Download</a></div>` : ''}
    <div class="grid2"><div><h4>Transcript</h4><div class="transcript">${n.transcript ? esc(n.transcript) : '<span class="muted">No transcript yet. Automatic transcription arrives in v2.</span>'}</div></div>
    <div><h4>Three takeaways</h4>${[['What changed', t.changed], ['What to do next', t.next], ['What to watch for', t.watch]].map(([k, v]) => `<div class="take"><b>${k}</b>${v ? esc(v) : '<span class="muted">—</span>'}</div>`).join('')}</div></div></div>`;
}
const recorderFields = `<label>Audio</label><div class="row"><button type="button" class="btn sm" data-act="record">● Record</button><span class="small muted rec-status">or upload a file:</span></div>
  <input type="file" name="file" accept="audio/*,.m4a,.mp3,.wav" style="margin-top:8px"><input type="hidden" name="recorded">`;

/* ---------- views ---------- */
const views = {
  ''() {
    const p = S.parent, flags = computeFlags(), doctors = [...new Set(S.visits.map(v => v.doctorName))];
    return `<section class="card hero"><a class="hero-link" href="#/profile"><span class="avatar lg">${initials(p.fullName)}</span>
      <div><h1>${esc(p.fullName)}</h1><div class="muted">${p.age} · ${esc(p.city)} · ${esc(p.coverage)}</div><div>${p.conditions.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div></div></a>
      <div class="hero-stats"><a href="#/meds"><b>${activeMeds().length}</b> active medications</a><a href="#/docs"><b>${S.documents.length}</b> documents</a><a href="#/flags">${flagBadges(flags)}</a></div></section>
    <section class="card attention ${flags.length ? '' : 'clear'}"><div class="between"><h2>Needs attention</h2><a href="#/flags" class="small">See all</a></div>
      ${flags.length ? flags.map(f => flagRow(f)).join('') : '<p class="muted">Nothing needs attention right now.</p>'}</section>
    <div class="toolbar"><input type="search" placeholder="Search: drug, doctor, symptom…" data-input="q" value="${esc(ui.q)}">
      <select data-change="doctor" style="flex:0 1 200px"><option value="">All doctors</option>${opts(doctors, ui.doctor)}</select></div>
    <div class="chips">${Object.keys(FILTERS).map(k => `<button class="chip ${ui.type === k ? 'on' : ''}" data-act="type" data-v="${k}">${k}</button>`).join('')}</div>
    ${canEdit() ? `<details class="card" style="padding:4px 16px"><summary>+ Add a family note</summary><form data-form="note"><textarea name="text" required placeholder="e.g. Picked up the refill at CVS."></textarea><div class="row" style="margin:10px 0"><button class="btn">Save note</button></div></form></details>` : ''}
    <div id="feed">${feed()}</div>`;
  },

  visit(id) {
    const v = find('visits', id); if (!v) return notFound();
    const changes = S.medChanges.filter(c => c.visitId === id), docs = docsOf(id), notes = notesOf(id);
    return `<a href="#/" class="small">← Timeline</a>
    <section class="card"><div class="between"><div><div class="small muted">${fmt(v.date)} · ${esc(v.clinic)}</div><h1>${esc(v.doctorName)}</h1><div>${esc(v.specialty)} ${pill(v.status === 'Completed' ? 'ok' : 'neutral', v.status)}</div></div>
      ${canEdit() ? `<div class="row"><a class="btn sm ghost" href="#/edit/${v.id}">Edit</a><button class="btn sm danger" data-act="del-visit" data-id="${v.id}">Delete</button></div>` : ''}</div>
      <dl class="kv" style="margin-top:14px"><dt>Purpose</dt><dd>${esc(v.purpose)}</dd>
      ${v.questions.length ? `<dt>Family's questions</dt><dd><ul class="clean">${v.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></dd>` : ''}
      <dt>Doctor's comments</dt><dd>${esc(v.doctorComments) || '<span class="muted">Not recorded yet</span>'}</dd>
      <dt>Outcome</dt><dd>${esc(v.outcome) || '—'}</dd><dt>Next steps</dt><dd>${esc(v.nextSteps) || '—'}</dd>
      <dt>Follow-up</dt><dd>${v.followUpDate ? fmt(v.followUpDate) : '—'}</dd></dl>
      <div class="by">Added by ${esc(who(v.createdBy))} · ${fmt(v.createdAt)}</div></section>
    <h2>Voice notes</h2>${notes.map(voiceNote).join('') || '<p class="muted">No voice note for this visit.</p>'}
    ${canEdit() ? `<details class="card" style="padding:4px 16px"><summary>+ Add voice note</summary><form data-form="voice" data-visit="${id}">
      ${field('Title', 'title', `${v.doctorName} — ${fmt(v.date)}`)}${recorderFields}
      ${field('Transcript (optional — paste or type)', 'transcript', '', 'textarea')}${field('What changed', 'changed')}${field('What to do next', 'next')}${field('What to watch for', 'watch')}
      <div class="row" style="margin:14px 0"><button class="btn">Save voice note</button></div></form></details>` : ''}
    <h2>Documents</h2>${docs.length ? `<div class="docgrid">${docs.map(docCard).join('')}</div>` : '<p class="muted">No documents attached.</p>'}
    ${canEdit() ? docForm(id) : ''}
    <h2>Medication changes at this visit</h2>
    ${changes.length ? changes.map(c => { const m = find('medications', c.medicationId); return `<div class="entry t-med"><span class="dot"></span><div class="entry-body"><div class="entry-title">${esc(m.name)} — ${esc(c.kind)}</div><div class="entry-sum">${c.oldDose ? esc(c.oldDose) + ' → ' : ''}<b>${esc(c.newDose)}</b> · ${esc(c.reason)}</div></div></div>`; }).join('') : '<p class="muted">No medication changes.</p>'}`;
  },

  add() { return visitForm(); },
  edit(id) { return visitForm(find('visits', id)); },

  flags() {
    const flags = computeFlags(), resolved = Object.entries(S.flagStatus).filter(([, s]) => s.status === 'Done');
    return `<h1>Needs attention</h1><p class="muted">Computed from the record: follow-ups, refills, lab trends, missing summaries.</p>
    <section class="card">${flags.length ? flags.map(f => flagRow(f, true)).join('') : '<p class="muted">Nothing needs attention right now.</p>'}</section>
    <h2>Resolved</h2><section class="card">${resolved.length ? resolved.map(([, s]) => `<div class="flag-row">${pill('ok', 'Done')}<div><b>${esc(s.title)}</b><div class="small muted">${esc(s.note || '')} — resolved by ${esc(who(s.by))} · ${fmt(s.at)}</div></div></div>`).join('') : '<p class="muted">No resolved flags yet.</p>'}</section>`;
  },

  meds() {
    const active = activeMeds(), stopped = S.medications.filter(m => m.status === 'Stopped');
    return `<h1>Medications</h1>
    <section class="card"><h2>Active (${active.length})</h2>${active.map(m => {
      const days = m.perDay ? Math.floor(m.tabletsRemaining / m.perDay) : null;
      return `<div class="med"><div class="between"><div><b>${esc(m.name)} ${esc(m.dose)}</b> ${m.status === 'Changed' ? pill('Medium', 'Dose changed') : ''}<div class="small muted">${esc(m.frequency)} · ${esc(m.purpose)} · since ${fmt(m.startDate)}</div>
        <div class="small">Prescribed by ${esc(m.prescribedBy)}${m.visitId ? ' · ' + visitLink(find('visits', m.visitId)) : ''}</div></div>
        <div class="small" style="text-align:right">${days === null ? 'As needed' : `<b>${days} days</b> left`}<br><input class="qty" type="number" min="0" value="${m.tabletsRemaining}" data-change="tablets" data-id="${m.id}" ${canEdit() ? '' : 'disabled'} aria-label="Tablets remaining"> tablets</div></div>
        ${days !== null ? `<div class="bar ${days <= 7 ? 'warn' : ''}"><i style="width:${Math.min(100, days / 90 * 100)}%"></i></div>` : ''}</div>`;
    }).join('')}</section>
    <section class="card"><h2>Change history</h2>${S.medChanges.slice().sort((a, b) => b.date.localeCompare(a.date)).map(c => { const m = find('medications', c.medicationId); return `<div class="med"><b>${esc(m.name)}</b> — ${esc(c.kind)} · ${fmt(c.date)}<div>${c.oldDose ? esc(c.oldDose) + ' → ' : ''}<b>${esc(c.newDose)}</b></div><div class="small muted">${esc(c.reason)} · at ${visitLink(find('visits', c.visitId))}</div></div>`; }).join('')}</section>
    <section class="card"><h2>Stopped</h2>${stopped.map(m => `<div class="med"><b>${esc(m.name)} ${esc(m.dose)}</b><div class="small muted">${fmt(m.startDate)} → stopped ${fmt(m.stopDate)}</div><div class="small">${esc(m.stopReason)}</div></div>`).join('') || '<p class="muted">None.</p>'}</section>`;
  },

  docs() {
    const types = ['All', 'Lab report', 'Prescription', 'Discharge summary', 'Imaging', 'Other'];
    const list = S.documents.filter(d => ui.docType === 'All' || d.type === ui.docType).sort((a, b) => ui.docSort === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
    return `<div class="between"><h1>Documents</h1><button class="btn sm ghost" data-act="docsort">${ui.docSort === 'desc' ? 'Newest first' : 'Oldest first'}</button></div>
    <div class="chips">${types.map(t => `<button class="chip ${ui.docType === t ? 'on' : ''}" data-act="doctype" data-v="${t}">${t}</button>`).join('')}</div>
    ${list.length ? `<div class="docgrid">${list.map(docCard).join('')}</div>` : '<div class="empty">No documents of this type.</div>'}
    ${canEdit() ? docForm('') : ''}`;
  },

  doc(id) {
    const d = find('documents', id); if (!d) return notFound();
    return `<a href="javascript:history.back()" class="small">← Back</a><h1>${esc(d.title)}</h1>
    <p class="muted">${esc(d.type)} · ${fmt(d.date)} · Visit: ${visitLink(find('visits', d.visitId))} · Uploaded by ${esc(who(d.uploadedBy))} on ${fmt(d.uploadedAt)}</p>${docPaper(d)}`;
  },

  packet() {
    return `<h1>Second-opinion packet</h1><p class="muted">Everything a new doctor needs, generated from the record.</p>
    <form class="card" data-form="packet"><div class="form-grid">${field('From', 'from', addDays(DEMO_TODAY, -183), 'date')}${field('To', 'to', DEMO_TODAY, 'date')}</div>
      <div class="row" style="margin-top:14px"><button class="btn">Create packet</button></div></form>
    <h2>Packet history</h2><section class="card">${S.packets.length ? S.packets.map(p => `<div class="flag-row"><div><a href="#/packet/${p.id}"><b>${fmt(p.from)} – ${fmt(p.to)}</b></a><div class="small muted">Created by ${esc(who(p.by))} · ${fmt(p.at)} · ${p.visits} visits, ${p.docs} documents</div></div></div>`).join('') : '<p class="muted">No packets yet.</p>'}</section>`;
  },

  family() {
    return `<h1>Family</h1><section class="card">${S.members.map(m => `<div class="flag-row" style="align-items:center"><span class="avatar">${initials(m.name)}</span><div style="flex:1"><b>${esc(m.name)}</b><div class="small muted">${esc(m.relation)} · ${esc(m.city)}</div></div>${pill(m.role === 'Owner' ? 'ok' : 'neutral', m.role)}</div>`).join('')}
      <label>Viewing as</label><select data-change="user">${opts(S.members.map(m => [m.id, `${m.name} (${m.role})`]), S.currentUser)}</select></section>
    <section class="card"><h2>Invite family member</h2><p class="small muted">Owners and contributors can invite. Demo: no email or SMS is sent.</p>
      <div class="row"><button class="btn" data-act="invite">Create invite link</button></div><div id="invite"></div></section>
    <section class="card"><h2>Recent activity</h2>${S.activity.slice(0, 10).map(a => `<div class="flag-row"><span class="avatar">${initials(find('members', a.by)?.name || '?')}</span><div><b>${esc(who(a.by))}</b> ${esc(a.text)}<div class="small muted">${fmt(a.at)}</div></div></div>`).join('')}</section>`;
  },

  profile(mode) {
    const p = S.parent, flags = computeFlags();
    if (mode === 'edit') return `<h1>Edit profile</h1><form class="card" data-form="profile"><div class="form-grid">
      ${field('Full name', 'fullName', p.fullName)}${field('Age', 'age', p.age, 'number')}${field('City', 'city', p.city)}${field('Blood group', 'bloodGroup', p.bloodGroup)}
      ${field('Conditions (comma-separated)', 'conditions', p.conditions.join(', '), 'text', 'full')}${field('Allergies (comma-separated)', 'allergies', p.allergies.join(', '), 'text', 'full')}
      ${field('Emergency contact name', 'ecName', p.emergencyContact.name)}${field('Emergency contact phone', 'ecPhone', p.emergencyContact.phone)}
      ${field('Relation', 'ecRelation', p.emergencyContact.relation)}${field('Primary care doctor', 'primaryDoctor', p.primaryDoctor)}</div>
      <div class="row" style="margin-top:16px"><button class="btn">Save</button><a class="btn ghost" href="#/profile">Cancel</a></div></form>`;
    return `<div class="between"><h1>${esc(p.fullName)}</h1>${canEdit() ? '<a class="btn sm ghost" href="#/profile/edit">Edit</a>' : ''}</div>
    <section class="card"><div class="hero-stats" style="border:0;padding:0"><span><b>${S.visits.length}</b> visits</span><span><b>${S.documents.length}</b> documents</span><span><b>${activeMeds().length}</b> active medications</span><a href="#/flags"><b>${flags.length}</b> open flags</a></div></section>
    <section class="card">${profileKV()}</section>`;
  }
};

function profileKV() {
  const p = S.parent, e = p.emergencyContact;
  return `<dl class="kv"><dt>Age / DOB</dt><dd>${p.age} · ${fmt(p.dob)}</dd><dt>City</dt><dd>${esc(p.city)}</dd><dt>Blood group</dt><dd>${esc(p.bloodGroup)}</dd>
    <dt>Conditions</dt><dd>${esc(p.conditions.join(', '))}</dd><dt>Allergies</dt><dd><b>${esc(p.allergies.join(', ') || 'None known')}</b></dd>
    <dt>Emergency contact</dt><dd>${esc(e.name)} (${esc(e.relation)}) · ${esc(e.phone)}</dd><dt>Primary care</dt><dd>${esc(p.primaryDoctor)}</dd><dt>Coverage</dt><dd>${esc(p.coverage || '')}</dd></dl>`;
}

function visitForm(v) {
  const isNew = !v; v = v || { date: DEMO_TODAY, status: 'Completed', questions: [] };
  return `<a href="${isNew ? '#/' : '#/visit/' + v.id}" class="small">← Cancel</a><h1>${isNew ? 'Add visit' : 'Edit visit'}</h1>
  <form class="card" data-form="visit" data-id="${v.id || ''}"><div class="form-grid">
    ${field('Date', 'date', v.date, 'date')}<div><label>Status</label><select name="status">${opts(['Scheduled', 'Completed', 'Cancelled'], v.status)}</select></div>
    ${field('Doctor', 'doctorName', v.doctorName)}${field('Specialty', 'specialty', v.specialty)}
    ${field('Clinic / hospital', 'clinic', v.clinic, 'text', 'full')}${field('Purpose / reason for visit', 'purpose', v.purpose, 'text', 'full')}
    ${field('Questions to ask (one per line)', 'questions', v.questions.join('\n'), 'textarea', 'full')}</div>
    <fieldset><legend>After the visit</legend><div class="form-grid">
    ${field("Doctor's comments", 'doctorComments', v.doctorComments, 'textarea', 'full')}${field('Outcome / summary', 'outcome', v.outcome, 'text', 'full')}
    ${field('Next steps', 'nextSteps', v.nextSteps, 'text', 'full')}${field('Follow-up date', 'followUpDate', v.followUpDate, 'date')}</div></fieldset>
    ${isNew ? `<fieldset><legend>Medication change (optional)</legend><div class="form-grid"><div><label>Medication</label><select name="medId"><option value="">None</option>${opts(activeMeds().map(m => [m.id, `${m.name} ${m.dose}`]))}</select></div>
      ${field('New dose', 'newDose')}${field('Reason', 'reason', '', 'text', 'full')}</div></fieldset>` : ''}
    <div class="row"><button class="btn">${isNew ? 'Save visit' : 'Save changes'}</button></div></form>`;
}
function docForm(visitId) {
  return `<details class="card" style="padding:4px 16px"><summary>+ Upload document</summary><form data-form="doc" data-visit="${visitId}"><div class="form-grid">
    <div><label>Type</label><select name="type">${opts(['Lab report', 'Prescription', 'Discharge summary', 'Imaging', 'Other'])}</select></div>${field('Date', 'date', DEMO_TODAY, 'date')}
    ${field('Title', 'title', '', 'text', 'full')}<div class="full"><label>File (PDF, JPG, PNG)</label><input type="file" name="file" accept="image/*,application/pdf" required></div></div>
    <div class="row" style="margin:14px 0"><button class="btn">Upload</button></div></form></details>`;
}
function packetDoc(p) {
  const P = S.parent, inR = d => d >= p.from && d <= p.to, visits = S.visits.filter(v => inR(v.date) && v.status === 'Completed').sort((a, b) => a.date.localeCompare(b.date));
  const docs = S.documents.filter(d => inR(d.date) && ['Lab report', 'Prescription', 'Imaging'].includes(d.type)), flags = computeFlags();
  return `<article class="packet"><div class="between"><div><div class="small muted">CareTrail second-opinion packet · ${fmt(p.from)} – ${fmt(p.to)}</div><h1>${esc(P.fullName)}</h1></div><div class="small muted">Prepared by ${esc(find('members', p.by)?.name)} · ${fmt(p.at)}</div></div>
  <h2>1. Patient summary</h2>${profileKV()}
  <h2>2. Active medications</h2><table><tr><th>Medication</th><th>Dose</th><th>Frequency</th><th>Since</th><th>Purpose</th></tr>${activeMeds().map(m => `<tr><td>${esc(m.name)}</td><td>${esc(m.dose)}</td><td>${esc(m.frequency)}</td><td>${fmt(m.startDate)}</td><td>${esc(m.purpose)}</td></tr>`).join('')}</table>
  <h2>3. Timeline digest</h2><table><tr><th>Date</th><th>Doctor</th><th>Specialty</th><th>Outcome</th></tr>${visits.map(v => `<tr><td>${fmt(v.date)}</td><td>${esc(v.doctorName)}</td><td>${esc(v.specialty)}</td><td>${esc(v.outcome)}</td></tr>`).join('')}</table>
  <h2>4. Visit summaries</h2>${visits.map(v => `<h3 style="margin-top:14px">${fmt(v.date)} — ${esc(v.doctorName)} (${esc(v.specialty)})</h3><p>${esc(v.doctorComments)}</p>${notesOf(v.id).filter(n => n.takeaways).map(n => `<div class="take"><b>What changed</b>${esc(n.takeaways.changed)}</div><div class="take"><b>What to do next</b>${esc(n.takeaways.next)}</div><div class="take"><b>What to watch for</b>${esc(n.takeaways.watch)}</div>`).join('')}`).join('')}
  <h2>5. Key documents</h2><table><tr><th>Date</th><th>Type</th><th>Title</th><th>Source</th></tr>${docs.map(d => `<tr><td>${fmt(d.date)}</td><td>${esc(d.type)}</td><td><a href="#/doc/${d.id}">${esc(d.title)}</a>${d.results ? `<div class="small muted">${d.results.filter(r => r.flag).map(r => `${esc(r.test)} ${esc(r.value)} (${r.flag})`).join(', ')}</div>` : ''}</td><td>${esc(d.source || '')}</td></tr>`).join('')}</table>
  <h2>6. Open flags</h2>${flags.length ? `<table>${flags.map(f => `<tr><td>${pill(f.severity, f.severity)}</td><td><b>${esc(f.title)}</b><div class="small muted">${esc(f.why)}</div></td></tr>`).join('')}</table>` : '<p>None.</p>'}
  <p class="small muted" style="margin-top:24px">Family-entered record shared with consent. Not a medical record from a provider. Demo data — fictional patient.</p></article>`;
}
views.packet = (base => id => {
  if (!id) return base();
  const p = S.packets.find(x => x.id === id); if (!p) return notFound();
  return `<div class="between no-print"><a href="#/packet" class="small">← Packets</a><div class="row"><button class="btn sm ghost" data-act="share" data-id="${p.id}">Share read-only link</button><button class="btn sm" data-act="print">Print / save as PDF</button></div></div><div id="share" class="no-print"></div>${packetDoc(p)}`;
})(views.packet);
const notFound = () => `<div class="empty">That item no longer exists. <a href="#/">Back to timeline</a></div>`;

/* ---------- router ---------- */
function render() {
  const [name = '', id] = location.hash.replace(/^#\/?/, '').split('/');
  const view = views[name] || views[''];
  document.getElementById('app').innerHTML = view(id);
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === name || (a.dataset.tab === '' && ['visit', 'add', 'edit', 'flags', 'profile'].includes(name))));
  document.getElementById('fab').style.display = canEdit() && !['add', 'edit', 'packet'].includes(name) ? '' : 'none';
  document.getElementById('me').innerHTML = `<span class="avatar">${initials(me().name)}</span>${esc(me().name.split(' ')[0])}`;
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ---------- events ---------- */
let rec = null;
async function toggleRecord(btn) {
  if (rec) return rec.stop();
  const form = btn.closest('form'), status = form.querySelector('.rec-status');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType }); rec = null;
      form.recorded.value = await readFile(blob);
      status.textContent = `Recording ready (${Math.round(blob.size / 1024)} KB)`; btn.textContent = '● Record again';
    };
    rec.start(); btn.textContent = '■ Stop'; status.textContent = 'Recording…';
  } catch (e) { toast('Microphone not available — upload an audio file instead.'); }
}

const actions = {
  type: el => { ui.type = el.dataset.v; render(); },
  doctype: el => { ui.docType = el.dataset.v; render(); },
  docsort: () => { ui.docSort = ui.docSort === 'desc' ? 'asc' : 'desc'; render(); },
  speed: el => { document.getElementById(el.dataset.id).playbackRate = +el.dataset.v; el.parentElement.querySelectorAll('.speed').forEach(b => b.classList.toggle('on', b === el)); },
  record: el => toggleRecord(el),
  print: () => window.print(),
  reset: () => { if (confirm('Restore the original demo data? Your additions will be removed.')) { localStorage.removeItem(KEY); S = structuredClone(SEED); location.hash = '#/'; render(); toast('Demo data restored'); } },
  'del-visit': el => {
    const id = el.dataset.id, n = docsOf(id).length + notesOf(id).length;
    if (!confirm(`Delete this visit?${n ? ` Its ${n} attachment${n > 1 ? 's' : ''} will also be removed.` : ''}`)) return;
    const v = find('visits', id);
    ['visits', 'documents', 'voiceNotes', 'medChanges'].forEach(k => S[k] = S[k].filter(x => x.id !== id && x.visitId !== id));
    commit(`deleted ${v.doctorName} visit (${fmt(v.date)})`, '#/');
  },
  'flag-done': el => {
    const f = computeFlags().find(x => x.key === el.dataset.k), note = prompt('Optional note (e.g. "Booked for Jan 20")', '');
    if (note === null) return;
    S.flagStatus[f.key] = { status: 'Done', title: f.title, severity: f.severity, note, by: S.currentUser, at: DEMO_TODAY };
    commit(`resolved flag: ${f.title}`); toast('Marked done');
  },
  'flag-snooze': el => {
    const f = computeFlags().find(x => x.key === el.dataset.k);
    S.flagStatus[f.key] = { status: 'Snoozed', title: f.title, until: addDays(DEMO_TODAY, +el.dataset.v), by: S.currentUser, at: DEMO_TODAY };
    commit(`snoozed flag for ${el.dataset.v} days: ${f.title}`); toast(`Snoozed for ${el.dataset.v} days`);
  },
  invite: () => {
    const link = `https://caretrail.app/join/${Math.random().toString(36).slice(2, 10)}`;
    document.getElementById('invite').innerHTML = shareBox(link, 'Anyone with this link can join as a Viewer. You can change their role later.');
  },
  share: el => { document.getElementById('share').innerHTML = shareBox(`https://caretrail.app/p/${el.dataset.id}`, 'Read-only, no account needed. (Demo: link is simulated.)'); },
  copy: el => { navigator.clipboard?.writeText(el.dataset.v); toast('Link copied'); }
};
const shareBox = (link, note) => `<div class="card" style="margin:12px 0"><div class="row"><input readonly value="${link}" style="flex:1"><button class="btn sm" data-act="copy" data-v="${link}">Copy</button></div><p class="small muted">${note}</p></div>`;

const forms = {
  async note(fd) { S.notes.push({ id: uid('t'), date: DEMO_TODAY, text: fd.get('text'), createdBy: S.currentUser }); commit('added a note'); toast('Note added'); },
  async visit(fd, form) {
    const id = form.dataset.id, get = k => (fd.get(k) || '').trim();
    const data = { date: get('date'), status: get('status'), doctorName: get('doctorName') || 'Unknown doctor', specialty: get('specialty') || 'General', clinic: get('clinic'), purpose: get('purpose'),
      questions: get('questions').split('\n').map(s => s.trim()).filter(Boolean), doctorComments: get('doctorComments'), outcome: get('outcome'), nextSteps: get('nextSteps'), followUpDate: get('followUpDate') };
    if (id) { Object.assign(find('visits', id), data); return commit(`edited ${data.doctorName} visit`, `#/visit/${id}`); }
    const v = { id: uid('v'), ...data, createdBy: S.currentUser, createdAt: nowStamp() };
    S.visits.push(v);
    const m = find('medications', get('medId'));
    if (m && get('newDose')) { S.medChanges.push({ id: uid('c'), medicationId: m.id, visitId: v.id, kind: 'Dose changed', oldDose: m.dose, newDose: get('newDose'), date: v.date, reason: get('reason') || 'Changed at visit' }); Object.assign(m, { dose: get('newDose'), status: 'Changed', visitId: v.id }); }
    commit(`recorded ${v.doctorName} (${v.specialty}) visit`, `#/visit/${v.id}`); toast('Visit saved');
  },
  async voice(fd, form) {
    const file = fd.get('file'), audioUrl = fd.get('recorded') || (file && file.size ? await readFile(file) : '');
    if (!audioUrl) return toast('Record or choose an audio file first.');
    const t = { changed: fd.get('changed'), next: fd.get('next'), watch: fd.get('watch') };
    S.voiceNotes.push({ id: uid('n'), visitId: form.dataset.visit, title: fd.get('title'), audioUrl, transcript: fd.get('transcript'), takeaways: Object.values(t).some(Boolean) ? t : null, recordedBy: S.currentUser, recordedAt: nowStamp() });
    commit(`added a voice note to ${find('visits', form.dataset.visit).doctorName} visit`); toast('Voice note saved');
  },
  async doc(fd, form) {
    const file = fd.get('file'), fileUrl = file.type.startsWith('image/') ? await compressImage(file) : await readFile(file);
    S.documents.push({ id: uid('d'), visitId: form.dataset.visit || null, type: fd.get('type'), title: fd.get('title') || file.name, date: fd.get('date'), fileUrl, source: 'Uploaded by family', uploadedBy: S.currentUser, uploadedAt: nowStamp() });
    commit(`uploaded ${fd.get('type').toLowerCase()}: ${fd.get('title') || file.name}`); toast('Document uploaded');
  },
  async packet(fd) {
    const from = fd.get('from'), to = fd.get('to'), inR = d => d >= from && d <= to;
    const p = { id: uid('p'), by: S.currentUser, at: DEMO_TODAY, from, to, visits: S.visits.filter(v => inR(v.date)).length, docs: S.documents.filter(d => inR(d.date)).length };
    S.packets.unshift(p); commit('created a second-opinion packet', `#/packet/${p.id}`);
  },
  async profile(fd) {
    const g = k => fd.get(k).trim(), list = k => g(k).split(',').map(s => s.trim()).filter(Boolean);
    Object.assign(S.parent, { fullName: g('fullName'), age: +g('age'), city: g('city'), bloodGroup: g('bloodGroup'), conditions: list('conditions'), allergies: list('allergies'), primaryDoctor: g('primaryDoctor'), emergencyContact: { name: g('ecName'), phone: g('ecPhone'), relation: g('ecRelation') } });
    commit('updated the parent profile', '#/profile');
  }
};

document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) { e.preventDefault(); actions[el.dataset.act](el); } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); forms[f.dataset.form](new FormData(f), f); } });
document.addEventListener('input', e => { if (e.target.dataset.input === 'q') { ui.q = e.target.value; document.getElementById('feed').innerHTML = feed(); } });
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.change;
  if (k === 'doctor') { ui.doctor = el.value; document.getElementById('feed').innerHTML = feed(); }
  if (k === 'user') { S.currentUser = el.value; commit(); toast(`Now viewing as ${me().name}`); }
  if (k === 'tablets') { const m = find('medications', el.dataset.id); m.tabletsRemaining = Math.max(0, +el.value); commit(`updated ${m.name} tablet count to ${m.tabletsRemaining}`); }
});

render();
