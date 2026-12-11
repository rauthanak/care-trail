// Records the CareTrail demo: drives Chrome (headless) through the real app on localhost via the DevTools protocol,
// captures frames, and writes demo/out/timeline.json for make-video.js. Usage: node dev-server.js & node demo/record.js
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const CUT = process.env.CUT || '', SHORT = ['short', 'phone', 'web'].includes(CUT), PHONE = CUT === 'phone', OUT = path.join(__dirname, CUT ? `out-${CUT}` : 'out'), FR = path.join(OUT, 'frames'), APP = process.env.APP || 'http://localhost:3000/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', PORT = 9444;
const dur = id => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(OUT, 'vo', id + '.wav')]).toString();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// In-page helpers: a visible cursor, click ripples, typing, overlays for title cards.
const HELPERS = `window.__d = {
  sleep: ms => new Promise(r => setTimeout(r, ms)),
  host() { return document.querySelector('dialog[open]') || document.body; },
  init() {
    const st = document.createElement('style');
    st.textContent = '@keyframes rip{from{transform:scale(.3);opacity:.7}to{transform:scale(2.4);opacity:0}}.__rip{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(31,111,107,.45);pointer-events:none;z-index:2147483646;animation:rip .6s ease-out forwards}#__cur{position:fixed;left:720px;top:460px;width:26px;height:26px;z-index:2147483647;pointer-events:none;transition:left .7s cubic-bezier(.4,0,.2,1),top .7s cubic-bezier(.4,0,.2,1)}#__ov{position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;transition:opacity .6s}@keyframes pop{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}';
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = '__cur';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 9-6.5 1.6L9.7 19z" fill="#1f2a2e" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    if (window.__phone) { c.style.marginLeft = c.style.marginTop = '-14px'; c.innerHTML = '<div style="width:28px;height:28px;border-radius:50%;background:rgba(31,111,107,.32);border:2px solid rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.3)"></div>'; }
    document.body.appendChild(c); this.cur = c;
  },
  el(s) { return typeof s === 'string' ? document.querySelector(s) : s; },
  async move(s, opts = {}) {
    const e = this.el(s); if (!e) throw new Error('missing ' + s);
    if (opts.scroll !== false) { e.scrollIntoView({ block: opts.block || 'center', behavior: 'smooth' }); await this.sleep(500); }
    const h = this.host(); if (this.cur.parentNode !== h) h.appendChild(this.cur);
    const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, opts.dx || 60), y = r.top + r.height / 2;
    this.cur.style.left = x + 'px'; this.cur.style.top = y + 'px'; await this.sleep(opts.wait || 750); return e;
  },
  async click(s, opts) {
    const e = await this.move(s, opts), r = document.createElement('div'); r.className = '__rip';
    r.style.left = this.cur.style.left; r.style.top = this.cur.style.top; this.host().appendChild(r); setTimeout(() => r.remove(), 700);
    await this.sleep(160); e.click(); await this.sleep(550); return e;
  },
  async type(s, text, cps, every, fn) {
    const e = await this.move(s); e.focus();
    for (let i = 1; i <= text.length; i++) { e.value = text.slice(0, i); e.dispatchEvent(new Event('input', { bubbles: true })); if (fn && i % every === 0) fn(e.value); await this.sleep(1000 / cps); }
    return e;
  },
  async until(fn, ms = 25000) { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await this.sleep(200); } return false; },
  async scroll(y, ms = 1100) { window.scrollTo({ top: y, behavior: 'smooth' }); await this.sleep(ms); },
  overlay(html, bg) { this.clear(true); const o = document.createElement('div'); o.id = '__ov'; o.style.background = bg; o.innerHTML = html; if (window.__phone) o.firstElementChild.style.transform = 'scale(.48)'; document.body.appendChild(o); },
  async clear(now) { const o = document.getElementById('__ov'); if (!o) return; if (now) return o.remove(); o.style.opacity = 0; await this.sleep(600); o.remove(); }
};`;

const MESS = `<div style="width:760px;font:16px system-ui;color:#1f2a2e">
  ${[['#e9f6ec', 'Sarah', 'Mom’s new prescription 📷 <span style="display:inline-block;width:120px;height:70px;background:#ccc;border-radius:6px;vertical-align:middle;filter:blur(1.5px)"></span>', 0],
     ['#fff', 'David', 'Did anyone get the lab results??', .7], ['#e9f6ec', 'Sarah', '📎 Lab_results_FINAL(2).pdf', 1.4],
     ['#fff', 'David', 'What did the cardiologist change? Was it 5mg or 10mg?', 2.3], ['#e9f6ec', 'Sarah', 'I think he changed it… not sure 🤷‍♀️', 3.2],
     ['#fff', 'Mark', '🎤 Voice message · 4:05', 4]].map(([bg, who, msg, d], i) =>
     `<div style="display:flex;justify-content:${i % 2 ? 'flex-start' : 'flex-end'};margin:10px 0;opacity:0;animation:pop .5s ${d}s forwards"><div style="background:${bg};padding:10px 14px;border-radius:14px;max-width:460px;box-shadow:0 2px 8px rgba(0,0,0,.08)"><div style="font-size:12px;color:#6b7478;font-weight:600">${who}</div>${msg}</div></div>`).join('')}
  </div>`;
const TITLE = `<div style="text-align:center;font-family:Georgia,serif;color:#1f2a2e;animation:pop .8s forwards">
  <div style="width:84px;height:84px;border-radius:22px;margin:0 auto 20px;background:#1f6f6b url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><path d=%22M9 22 L14 12 L18 18 L23 9%22 stroke=%22white%22 stroke-width=%223%22 fill=%22none%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>') center/70% no-repeat"></div>
  <div style="font-size:64px">CareTrail</div><div style="font:22px system-ui;color:#4b5559;margin-top:10px">One health timeline, shared with the people you trust.</div>
  <div style="font:14px system-ui;color:#8a9295;margin-top:26px">Demo · all data is fictional</div></div>`;
const END = TITLE.replace('One health timeline, shared with the people you trust.', 'AI does the paperwork. People stay in control.');

const SAID = "Took her to Dr Chen yesterday. Blood pressure is better, 130 over 80, but her ankles are swelling, so he lowered the amlodipine to 5 mg. He wants to see her again on February 3rd.";

// Each scene runs in the page; it lasts at least as long as its narration.
const SCENES = [
  { id: 's1', js: `__d.overlay(${JSON.stringify(MESS)}, 'linear-gradient(160deg,#eef2f1,#f7f4ee)'); await __d.sleep(1500);` },
  { id: 's2', js: `__d.overlay(${JSON.stringify(TITLE)}, '#f7f4ee'); await __d.sleep(5500); await __d.clear(); await __d.move('.pstrip h1'); await __d.move('.pstrip .ptags');` },
  { id: 's3', js: `await __d.move('.attention .sec-h'); for (const r of document.querySelectorAll('.attention .flag-row')) await __d.move(r, { dx: 220, wait: 1300 });
      await __d.move('.attention .spark', { wait: 900 }); await __d.move('.agenda .sec-h'); for (const r of [...document.querySelectorAll('.agenda .ag')].slice(0, 3)) await __d.move(r, { dx: 160, wait: 700 });` },
  { id: 's4', js: `await __d.move('.tl-feed .sec-h'); await __d.click('.tl-tools [data-v="Visits"]'); await __d.click('.tl-tools [data-v="Labs & reports"]'); await __d.click('.tl-tools [data-v="All"]');
      await __d.type('.tl-tools input[type=search]', 'potassium', 9); await __d.sleep(1600);
      const s = document.querySelector('.tl-tools input[type=search]'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true }));` },
  { id: 's5', vo: ['s5a', 'clip', 's5b'], js: `await __d.click('#feed a.entry[href="#/visit/v6"]'); await __d.sleep(600); await __d.scroll(0, 600);
      await __d.until(() => window.__t() >= window.__A - 0.6, 15000);
      const a = document.querySelector('audio'); await __d.click('.voice audio', { dx: 24 }); a.currentTime = 0; a.muted = true; a.play().catch(() => {});
      await __d.sleep(5800); a.pause();
      for (const t of document.querySelectorAll('.voice .take')) await __d.move(t, { dx: 200, wait: 1100, scroll: false });
      await __d.move('.voice .transcript', { dx: 200, wait: 600, scroll: false }); document.querySelector('.voice .transcript').scrollTo({ top: 200, behavior: 'smooth' }); await __d.sleep(900);` },
  { id: 's6', js: `await __d.click('#addtop'); await __d.click('.choice[data-v="visit"]'); await __d.move('.mic-big', { wait: 900 });
      const f = document.querySelector('[data-form=quickvisit]');
      await __d.type(f.elements.said, ${JSON.stringify(SAID)}, 24, 60, t => extractInto(f, 'visit', t, false).catch(() => {}));
      f.elements.said.dispatchEvent(new Event('change', { bubbles: true }));
      await __d.until(() => /Done/.test(f.querySelector('.ai-status').textContent));
      for (const k of ['doctorName', 'date', 'doctorComments', 'followUpDate']) await __d.move(f.elements[k], { wait: 700 });
      if (f.querySelector('.sug')) await __d.move('.sheet .sug', { wait: 1100 });
      await __d.click('.sheet [data-form=quickvisit] .btn:not(.ghost)'); await __d.sleep(1200);` },
  { id: 's7', js: `await __d.click('#topnav a[href="#/meds"]', { scroll: false }); for (const s of document.querySelectorAll('.slot')) await __d.move(s, { wait: 600 });
      await __d.click([...document.querySelectorAll('.seg span')].find(x => x.textContent.includes('List')), { scroll: false });
      await __d.click('[data-act=qty][data-id=m2][data-v="30"]'); await __d.sleep(500);
      await __d.move([...document.querySelectorAll('.card h2')].find(h => h.textContent.includes('What changed')), { block: 'start', wait: 900 });` },
  { id: 's8', js: `await __d.scroll(0, 400); await __d.click('#addtop', { scroll: false }); await __d.click('.choice[data-v="doc"]'); await __d.sleep(700);
      const f = document.querySelector('[data-form=doc]'), input = f.elements.file; await __d.move(input);
      const b = await (await fetch('demo/lab-report.png')).blob(), dt = new DataTransfer(); dt.items.add(new File([b], 'quest-lab-report.png', { type: 'image/png' }));
      input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
      await __d.until(() => /Done|found/.test(f.querySelector('.ai-status').textContent));
      await __d.move(f.querySelector('.doc-review .review'), { wait: 1500 }); await __d.move(f.querySelector('.doc-review table'), { wait: 1400 });
      await __d.click(f.querySelector('.form-actions .btn')); await __d.sleep(400); await __d.scroll(0, 900);
      for (const c of [...document.querySelectorAll('.tcard')].slice(0, 3)) await __d.move(c, { dx: 120, wait: 800, scroll: false });` },
  { id: 's9', js: `await __d.click('#topnav a[href="#/"]', { scroll: false }); await __d.click('.attention a[href="#/flags"]', { scroll: false }); await __d.sleep(300);
      await __d.click('[data-act=flag-done]'); const n = document.querySelector('[data-form=flagdone] input');
      await __d.type(n, 'Booked for Feb 3', 16); await __d.click('[data-form=flagdone] .btn');` },
  { id: 's10', js: `await __d.scroll(0, 300); await __d.click('#addtop', { scroll: false }); await __d.click('.choice[data-v="visit"]');
      await __d.click([...document.querySelectorAll('.sheet .seg span')].find(x => x.textContent === 'Upcoming'), { scroll: false });
      for (const c of [...document.querySelectorAll('.sheet .addq')].slice(0, 2)) await __d.click(c);
      await __d.move('.sheet textarea[name=questions]', { wait: 900 }); closeSheet();` },
  { id: 's11', js: `await __d.click('#topnav a[href="#/sharing"]', { scroll: false });
      for (const p of [...document.querySelectorAll('.maincol .person')].slice(0, 5)) await __d.move(p, { dx: 160, wait: 650 });
      await __d.move('[data-form=invite] .seg', { wait: 800 });` },
  { id: 's12', js: `await __d.click('#topnav a[href="#/packet"]', { scroll: false }); await __d.click('[data-form=packet] .btn'); await __d.sleep(500);
      for (const y of [500, 1100, 1700]) await __d.scroll(y, 1000);
      __d.overlay(${JSON.stringify(END)}, '#f7f4ee'); await __d.sleep(3200);` }
];

// Short cut (< 2 min): same steps, fewer scenes, its own narration; a dedicated trends beat.
const byId = Object.fromEntries(SCENES.map(x => [x.id, x]));
const SHORT_PLAN = [
  { id: 'k1', js: byId.s1.js },
  { id: 'k2', js: byId.s2.js.replace('5500', '4200') },
  { id: 'k3', js: byId.s3.js },
  { id: 'k5', vo: ['k5a', 'clip', 'k5b'], clip: 4.2, js: byId.s5.js.replace('await __d.sleep(5800)', 'await __d.sleep(4200)') },
  { id: 'k6', js: byId.s6.js },
  { id: 'k8', js: byId.s8.js.replace(/for \(const c of \[\.\.\.document\.querySelectorAll\('\.tcard'\)\]\.slice\(0, 3\)\)[^;]*;/, '') },
  { id: 'k9', js: `await __d.move('.sec-h h2', { wait: 600 }); const cards = [...document.querySelectorAll('.tcard')];
      for (const c of cards.slice(0, 4)) await __d.move(c, { dx: 140, wait: 900, scroll: false });
      await __d.move(cards[0].querySelector('.trend svg'), { dx: 150, wait: 1400, scroll: false });` },
  { id: 'k12', js: `await __d.click('#topnav a[href="#/sharing"]', { scroll: false });
      for (const p of [...document.querySelectorAll('.maincol .person')].slice(0, 5)) await __d.move(p, { dx: 160, wait: 450 });
      await __d.click('#topnav a[href="#/packet"]', { scroll: false }); await __d.click('[data-form=packet] .btn'); await __d.sleep(400);
      for (const y of [500, 1100]) await __d.scroll(y, 900);
      __d.overlay(${JSON.stringify(END)}, '#f7f4ee'); await __d.sleep(3000);` }
];
const PHONE_PLAN = SHORT_PLAN.map(x => ({ ...x, js: x.js.replaceAll('#addtop', '#fab').replaceAll('#topnav a', '#tabs a').replaceAll('scroll: false', 'scroll: true')
  .replace(/__d\.overlay\(.*?\);\s*await __d\.sleep\(3000\);/s, 'await __d.scroll(1700, 900);') }));
// Web-first cut: the short desktop story without its end card (the phone beat + end card are added in make-web-video.js).
const WEB_PLAN = SHORT_PLAN.map(x => ({ ...x, js: x.js.replace(/__d\.overlay\(.*?\);\s*await __d\.sleep\(3000\);/s, '') }));
const PLAN = PHONE ? PHONE_PLAN : CUT === 'web' ? WEB_PLAN : SHORT ? SHORT_PLAN : SCENES;

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.wait = {}; this.on = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && this.wait[d.id]) { this.wait[d.id](d); delete this.wait[d.id]; } else if (d.method && this.on[d.method]) this.on[d.method](d.params); }; }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise(r => (this.wait[id] = r)); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.warn('  scene error:', r.result.exceptionDetails.exception?.description?.split('\n')[0]); return r; }
}

(async () => {
  fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(OUT, 'chrome')}`, '--window-size=1440,900', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch (e) { await sleep(200); } }
  const page = targets.find(t => t.type === 'page'), ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r)); const cdp = new CDP(ws);
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
  const VW = PHONE ? 390 : 1440, VH = PHONE ? 844 : 900, DPR = PHONE ? 2 : 1;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: DPR, mobile: PHONE });
  if (PHONE) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Page.navigate', { url: APP }); await sleep(1500);
  await cdp.eval(`localStorage.clear(); localStorage.setItem('caretrail-welcome-dismissed', '1');`);
  // Start on the timeline (first visits otherwise land on the #/welcome story page).
  await cdp.send('Page.navigate', { url: APP.replace(/#.*$/, '') + '#/' }); await sleep(400); await cdp.send('Page.reload'); await sleep(1800);
  await cdp.eval(`window.__phone = ${PHONE};` + HELPERS + ` __d.init();`);

  const frames = []; let n = 0;
  cdp.on['Page.screencastFrame'] = p => { const f = path.join(FR, `f${String(n++).padStart(5, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({ f, t: p.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: p.sessionId }); };
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: VW * DPR, maxHeight: VH * DPR, everyNthFrame: 1 });
  await sleep(500);

  const CLIP = 5.8, scenes = [];
  for (const sc of PLAN) {
    const parts = sc.vo || [sc.id], lens = parts.map(p => (p === 'clip' ? (sc.clip || CLIP) : dur(p))), need = lens.reduce((a, b) => a + b, 0) + 0.25 * (parts.length - 1) + 0.9;
    const start = Date.now() / 1000;
    await cdp.eval(`window.__t0 = ${start}; window.__t = () => Date.now() / 1000 - window.__t0; window.__A = ${lens[0] + 0.25};`);
    console.log(`${sc.id}: narration ${need.toFixed(1)}s`);
    await cdp.eval(sc.js);
    const left = need - (Date.now() / 1000 - start); if (left > 0) await sleep(left * 1000);
    await cdp.eval(`if (document.querySelector('dialog[open]') && '${sc.id}' !== 's6') {} `);
    scenes.push({ id: sc.id, parts, lens, start, end: Date.now() / 1000 });
  }
  await sleep(600); await cdp.send('Page.stopScreencast'); await sleep(300);
  fs.writeFileSync(path.join(OUT, 'timeline.json'), JSON.stringify({ frames, scenes, end: Date.now() / 1000 }, null, 1));
  console.log(`frames: ${frames.length}, length: ${(Date.now() / 1000 - frames[0].t).toFixed(1)}s`);
  ws.close(); chrome.kill();
})().catch(e => { console.error(e); process.exit(1); });
