// Phone demo: puts the phone recording (demo/out-phone) inside an iPhone frame on a 1920x1080 canvas with a caption per scene,
// then a closing "same record on the web" beat and an end card. Usage: CUT=phone node demo/record.js && node demo/make-phone-video.js
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out-phone'), A = path.join(OUT, 'assets'), { frames, scenes, end } = require(path.join(OUT, 'timeline.json'));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', APP = process.env.APP || 'http://localhost:3000/';
const ff = args => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const dur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
fs.mkdirSync(A, { recursive: true });

// ---- layout (px on the 1920x1080 canvas) ----
const SCR = { x: 1190, y: 90, w: 416, h: 900 }, BEZ = 16;
const CAPTIONS = {
  k1: ['The problem', 'Scattered chats, lost PDFs, forgotten advice'],
  k2: ['One health timeline', 'Owned by the person, shared with who they choose'],
  k3: ['What needs you, first', 'Alerts and what’s coming up'],
  k5: ['Every visit, in the doctor’s words', 'Voice note · three takeaways · transcript'],
  k6: ['Speak a visit', 'AI fills the form. You confirm.'],
  k8: ['Lab reports read themselves', 'Every value, compared with last time'],
  k9: ['Trends at a glance', 'Worsening results flagged automatically'],
  k12: ['You decide who sees it', 'And a one-page summary for any doctor']
};
const LOGO = `<div style="width:72px;height:72px;border-radius:20px;background:#1f6f6b url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><path d=%22M9 22 L14 12 L18 18 L23 9%22 stroke=%22white%22 stroke-width=%223%22 fill=%22none%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>') center/70% no-repeat"></div>`;
const page = (body, bg = 'transparent') => `<!DOCTYPE html><html><body style="margin:0;width:1920px;height:1080px;background:${bg};font-family:system-ui;color:#1f2a2e;position:relative;overflow:hidden">${body}</body></html>`;
const BG = 'radial-gradient(circle at 75% 45%, #e3efed 0, #f7f4ee 55%)';
function shot(name, html, transparent) {
  const f = path.join(A, name + '.html'); fs.writeFileSync(f, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1920,1080', ...(transparent ? ['--default-background-color=00000000'] : []), `--screenshot=${path.join(A, name + '.png')}`, 'file://' + f], { stdio: 'ignore' });
  return path.join(A, name + '.png');
}

// ---- assets ----
const bg = shot('bg', page(`<div style="position:absolute;left:150px;top:200px;display:flex;align-items:center;gap:22px">${LOGO}<span style="font:64px Georgia">CareTrail</span></div>
  <div style="position:absolute;left:152px;top:300px;font-size:24px;color:#4b5559;width:820px">One health timeline, shared with the people you trust.</div>`, BG));
const bezel = shot('bezel', page(`<div style="position:absolute;left:${SCR.x - BEZ}px;top:${SCR.y - BEZ}px;width:${SCR.w}px;height:${SCR.h}px;border:${BEZ}px solid #15191b;border-radius:64px;box-shadow:0 30px 80px rgba(0,0,0,.28),0 0 0 2px #3a4246"></div>
  <div style="position:absolute;left:${SCR.x + SCR.w / 2 - 56}px;top:${SCR.y + 12}px;width:112px;height:32px;border-radius:20px;background:#0b0d0e"></div>
  <div style="position:absolute;left:${SCR.x - BEZ - 4}px;top:${SCR.y + 170}px;width:4px;height:60px;border-radius:2px;background:#2a3034"></div>
  <div style="position:absolute;left:${SCR.x + SCR.w + BEZ}px;top:${SCR.y + 220}px;width:4px;height:96px;border-radius:2px;background:#2a3034"></div>`), true);
const caps = Object.fromEntries(Object.entries(CAPTIONS).map(([id, [t, s]], i) => [id, shot('cap-' + id, page(`<div style="position:absolute;left:150px;top:470px;width:900px">
  <div style="font:600 18px system-ui;letter-spacing:.12em;color:#1f6f6b">STEP ${i + 1} OF ${Object.keys(CAPTIONS).length}</div>
  <div style="font:54px Georgia;margin-top:12px;line-height:1.1">${t}</div><div style="font-size:26px;color:#4b5559;margin-top:14px">${s}</div></div>`), true)]));
// Closing beat: the same record on a laptop and a phone.
const desk = path.join(A, 'desktop.png');
execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900', `--user-data-dir=${path.join(A, 'chrome')}`, `--screenshot=${desk}`, APP + '#/'], { stdio: 'ignore' });
const homeFrame = frames[Math.floor(frames.findIndex(f => f.t >= scenes.find(s => s.id === 'k3').start + 1))].f;
const devices = shot('devices', page(`
  <div style="position:absolute;left:0;right:0;top:70px;text-align:center"><div style="font:600 18px system-ui;letter-spacing:.12em;color:#1f6f6b">SAME RECORD · EVERY SCREEN</div><div style="font:52px Georgia;margin-top:10px">Phone, web, tablet</div></div>
  <div style="position:absolute;left:250px;top:240px;width:1120px;height:700px;background:#15191b;border-radius:26px 26px 8px 8px;padding:18px 18px 22px;box-shadow:0 30px 80px rgba(0,0,0,.25)"><img src="file://${desk}" style="width:100%;height:100%;object-fit:cover;object-position:top;border-radius:8px"></div>
  <div style="position:absolute;left:170px;top:960px;width:1280px;height:24px;background:linear-gradient(#cfd3d5,#9aa1a5);border-radius:0 0 30px 30px"></div>
  <div style="position:absolute;left:1430px;top:330px;width:300px;height:649px;border:13px solid #15191b;border-radius:50px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.3);background:#fff"><img src="file://${homeFrame}" style="width:100%;height:100%;object-fit:cover"></div>`, BG));
const endCard = shot('end', page(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Georgia">
  <div style="transform:scale(1.25)">${LOGO}</div><div style="font-size:84px;margin-top:26px">CareTrail</div>
  <div style="font:30px system-ui;color:#4b5559;margin-top:14px">AI does the paperwork. People stay in control.</div>
  <div style="font:18px system-ui;color:#8a9295;margin-top:30px">Phone · Web · Tablet — demo data is fictional</div></div>`, BG));

// ---- phone footage: speed up only the slack (actions longer than the voice), never the doctor's clip scene ----
const t0 = frames[0].t, sceneOf = t => scenes.find(s => t >= s.start && t < s.end), factor = {};
scenes.forEach(s => { const actual = s.end - s.start, vo = s.lens.reduce((a, b) => a + b, 0) + 0.25 * (s.lens.length - 1);
  factor[s.id] = s.id === 'k5' ? 1 : Math.max(1, actual / Math.max(vo + 1.1, actual * 0.62)); });
let clock = 0; const newStart = {};
const list = frames.map((f, i) => { const sc = sceneOf(f.t), k = sc ? factor[sc.id] : 1;
  if (sc && newStart[sc.id] === undefined) newStart[sc.id] = clock;
  const d = Math.max(0.001, ((frames[i + 1]?.t ?? end) - f.t) / k); clock += d; return `file '${f.f}'\nduration ${d.toFixed(4)}`; }).join('\n') + `\nfile '${frames.at(-1).f}'\n`;
fs.writeFileSync(path.join(OUT, 'frames.txt'), list);
const TP = clock, W1 = dur(path.join(OUT, 'vo', 'w1.wav')) + 0.9, W2 = dur(path.join(OUT, 'vo', 'w2.wav')) + 1.6, TOTAL = +(TP + W1 + W2).toFixed(2);
console.log('phone part', TP.toFixed(1), 's; total', TOTAL, 's; speed-ups', JSON.stringify(Object.fromEntries(Object.entries(factor).map(([k, v]) => [k, +v.toFixed(2)]))));
ff(['-f', 'concat', '-safe', '0', '-i', path.join(OUT, 'frames.txt'), '-vf', `fps=30,scale=${SCR.w}:${SCR.h}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '16', path.join(OUT, 'phone.mp4')]);

// ---- audio: narration at each scene's new start, doctor clip in k5, then the web + end lines ----
const ins = [], fl = [];
const place = (file, at, extra = '') => { const k = ins.length, ms = Math.round(at * 1000); ins.push(file); fl.push(`[${k}]${extra}aresample=48000,adelay=${ms}|${ms}[a${k}]`); };
scenes.forEach(sc => { let at = (newStart[sc.id] ?? (sc.start - t0)) + 0.3;
  sc.parts.forEach((p, i) => { if (p === 'clip') place(path.join(__dirname, '..', 'audio', 'n3.m4a'), at, `atrim=0:${sc.lens[i]},afade=t=in:d=0.2,afade=t=out:st=${sc.lens[i] - 0.6}:d=0.6,volume=0.9,`);
    else place(path.join(OUT, 'vo', p + '.wav'), at); at += sc.lens[i] + 0.25; }); });
place(path.join(OUT, 'vo', 'w1.wav'), TP + 0.5); place(path.join(OUT, 'vo', 'w2.wav'), TP + W1 + 0.4);
ff([...ins.flatMap(f => ['-i', f]), '-filter_complex', `${fl.join(';')};${ins.map((_, k) => `[a${k}]`).join('')}amix=inputs=${ins.length}:normalize=0,apad,atrim=0:${TOTAL},loudnorm=I=-16:TP=-1.5:LRA=11[out]`, '-map', '[out]', '-ac', '2', '-ar', '48000', path.join(OUT, 'mix.wav')]);

// ---- composite ----
const imgs = [bg, bezel, ...Object.values(caps), devices, endCard];
const capIds = Object.keys(caps), between = (a, b) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`;
const ends = capIds.map((id, i) => (i + 1 < capIds.length ? newStart[capIds[i + 1]] : TP));
let g = `[0:v]setpts=PTS-STARTPTS[scr];[1:v][scr]overlay=${SCR.x}:${SCR.y}:eof_action=pass[v0];[v0][2:v]overlay=0:0[v1]`, last = 'v1';
capIds.forEach((id, i) => { const k = 3 + i, a = newStart[id] ?? 0, b = ends[i];
  g += `;[${k}:v]format=rgba,fade=in:st=${a.toFixed(2)}:d=0.4:alpha=1[c${i}];[${last}][c${i}]overlay=0:0:enable='${between(a, b)}'[w${i}]`; last = `w${i}`; });
const kd = 3 + capIds.length, ke = kd + 1;
g += `;[${kd}:v]format=rgba,fade=in:st=${TP.toFixed(2)}:d=0.7:alpha=1[dv];[${last}][dv]overlay=0:0:enable='gte(t,${TP.toFixed(2)})'[x1]`;
g += `;[${ke}:v]format=rgba,fade=in:st=${(TP + W1).toFixed(2)}:d=0.7:alpha=1[ec];[x1][ec]overlay=0:0:enable='gte(t,${(TP + W1).toFixed(2)})',format=yuv420p[vout]`;
ff(['-i', path.join(OUT, 'phone.mp4'), ...imgs.flatMap(f => ['-loop', '1', '-t', String(TOTAL), '-i', f]), '-i', path.join(OUT, 'mix.wav'),
  '-filter_complex', g, '-map', '[vout]', '-map', `${imgs.length + 1}:a`, '-r', '30', '-t', String(TOTAL),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(OUT, 'caretrail-demo-phone.mp4')]);
console.log('wrote demo/out-phone/caretrail-demo-phone.mp4 (' + TOTAL + 's)');
