// Web-first demo: the desktop story (demo/out-web), then an "also on your phone" beat using the phone recording
// (demo/out-phone, the speak-a-visit scene), then the end card. 1440x900, crossfades between parts.
// Usage: CUT=web node demo/tts.js && CUT=web node demo/record.js && node demo/make-web-video.js   (needs a phone recording too)
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out-web'), A = path.join(OUT, 'assets'), web = require(path.join(OUT, 'timeline.json')), phone = require(path.join(__dirname, 'out-phone', 'timeline.json'));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', W = 1440, H = 900, XF = 0.6;
const ff = args => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const dur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
const vo = id => path.join(OUT, 'vo', id + '.wav');
fs.mkdirSync(A, { recursive: true });

// Frames → video, speeding up only the slack in scenes where the action outlasts the voice (never the doctor's clip scene).
function framesToVideo({ frames, scenes, end }, file, size, only) {
  const inScene = t => scenes.find(s => t >= s.start && t < s.end), starts = {}, factor = {};
  scenes.forEach(s => { const actual = s.end - s.start, v = s.lens.reduce((a, b) => a + b, 0) + 0.25 * (s.lens.length - 1);
    factor[s.id] = only ? only.factor : s.id.startsWith('k5') ? 1 : Math.max(1, actual / Math.max(v + 1.1, actual * 0.62)); });
  const fr = only ? frames.filter(f => f.t >= only.from && f.t < only.to) : frames;
  let clock = 0;
  const list = fr.map((f, i) => { const sc = inScene(f.t); if (sc && starts[sc.id] === undefined) starts[sc.id] = clock;
    const d = Math.max(0.001, ((fr[i + 1]?.t ?? (only ? only.to : end)) - f.t) / (sc ? factor[sc.id] : 1)); clock += d; return `file '${f.f}'\nduration ${d.toFixed(4)}`; }).join('\n') + `\nfile '${fr.at(-1).f}'\n`;
  fs.writeFileSync(file + '.txt', list);
  ff(['-f', 'concat', '-safe', '0', '-i', file + '.txt', '-vf', `fps=30,scale=${size}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '16', file]);
  return { len: clock, starts };
}

// ---- assets (1440x900) ----
const LOGO = s => `<div style="width:${s}px;height:${s}px;border-radius:${s * 0.28}px;background:#1f6f6b url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22><path d=%22M9 22 L14 12 L18 18 L23 9%22 stroke=%22white%22 stroke-width=%223%22 fill=%22none%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>') center/70% no-repeat"></div>`;
const BG = 'radial-gradient(circle at 72% 50%, #dcebe8 0, #f7f4ee 58%)';
function shot(name, body, transparent) {
  const f = path.join(A, name + '.html');
  fs.writeFileSync(f, `<!DOCTYPE html><html><body style="margin:0;width:${W}px;height:${H}px;background:${transparent ? 'transparent' : BG};font-family:system-ui;color:#1f2a2e;position:relative;overflow:hidden">${body}</body></html>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${W},${H}`, ...(transparent ? ['--default-background-color=00000000'] : []), `--screenshot=${path.join(A, name + '.png')}`, 'file://' + f], { stdio: 'ignore' });
  return path.join(A, name + '.png');
}
const SCR = { x: 930, y: 70, w: 352, h: 760 }, BEZ = 14;
const phoneBg = shot('phone-bg', `
  <div style="position:absolute;left:120px;top:250px;width:640px">
    <div style="font:600 16px system-ui;letter-spacing:.14em;color:#1f6f6b">ALSO ON YOUR PHONE</div>
    <div style="font:52px/1.1 Georgia;margin-top:14px">Take it with you.</div>
    <div style="font-size:23px;line-height:1.45;color:#4b5559;margin-top:18px">Record a quick recap on your way out of the clinic. Snap a lab report on the spot. The same record, on every screen.</div>
    <div style="display:flex;gap:10px;margin-top:28px;font:600 15px system-ui">${['Phone', 'Web', 'Tablet'].map(x => `<span style="padding:8px 16px;border-radius:99px;background:#fff;border:1px solid #e6e0d6">${x}</span>`).join('')}</div></div>`);
const bezel = shot('bezel', `<div style="position:absolute;left:${SCR.x - BEZ}px;top:${SCR.y - BEZ}px;width:${SCR.w}px;height:${SCR.h}px;border:${BEZ}px solid #15191b;border-radius:56px;box-shadow:0 26px 70px rgba(0,0,0,.28),0 0 0 2px #3a4246"></div>
  <div style="position:absolute;left:${SCR.x + SCR.w / 2 - 48}px;top:${SCR.y + 10}px;width:96px;height:28px;border-radius:18px;background:#0b0d0e"></div>
  <div style="position:absolute;left:${SCR.x + SCR.w + BEZ}px;top:${SCR.y + 190}px;width:4px;height:84px;border-radius:2px;background:#2a3034"></div>`, true);
const endCard = shot('end', `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
  ${LOGO(84)}<div style="font:76px Georgia;margin-top:22px">CareTrail</div>
  <div style="font-size:27px;color:#4b5559;margin-top:12px">AI does the paperwork. People stay in control.</div>
  <div style="font-size:16px;color:#8a9295;margin-top:26px">On the web and on your phone · demo data is fictional</div></div>`);

// ---- parts ----
const webPart = framesToVideo(web, path.join(OUT, 'web.mp4'), `${W}:${H}`);
const P = dur(vo('p1')) + 1.0, E = dur(vo('w2')) + 1.8;
const k6 = phone.scenes.find(s => s.id === 'k6');   // phone: speak-a-visit, fitted to the phone narration
const phonePart = framesToVideo(phone, path.join(OUT, 'phone-screen.mp4'), `${SCR.w}:${SCR.h}`, { from: k6.start, to: k6.end, factor: (k6.end - k6.start) / (P + XF) });
ff(['-loop', '1', '-t', String(P + XF), '-i', phoneBg, '-i', path.join(OUT, 'phone-screen.mp4'), '-loop', '1', '-t', String(P + XF), '-i', bezel,
  '-filter_complex', `[0:v][1:v]overlay=${SCR.x}:${SCR.y}:eof_action=repeat[a];[a][2:v]overlay=0:0,format=yuv420p[v]`, '-map', '[v]', '-r', '30', '-t', String(P + XF), '-c:v', 'libx264', '-crf', '16', path.join(OUT, 'phone-part.mp4')]);
ff(['-loop', '1', '-t', String(E + XF), '-i', endCard, '-vf', 'format=yuv420p', '-r', '30', '-c:v', 'libx264', '-crf', '16', path.join(OUT, 'end-part.mp4')]);

// ---- join with crossfades ----
const T1 = webPart.len - XF, T2 = T1 + P, TOTAL = +(T2 + E + XF).toFixed(2);
ff(['-i', path.join(OUT, 'web.mp4'), '-i', path.join(OUT, 'phone-part.mp4'), '-i', path.join(OUT, 'end-part.mp4'),
  '-filter_complex', `[0:v]settb=AVTB,fps=30[a];[1:v]settb=AVTB,fps=30[b];[2:v]settb=AVTB,fps=30[c];[a][b]xfade=transition=fade:duration=${XF}:offset=${T1.toFixed(3)}[ab];[ab][c]xfade=transition=fade:duration=${XF}:offset=${T2.toFixed(3)},format=yuv420p[v]`,
  '-map', '[v]', '-c:v', 'libx264', '-crf', '18', path.join(OUT, 'video.mp4')]);

// ---- audio ----
const ins = [], fl = [];
const place = (file, at, pre = '') => { const k = ins.length, ms = Math.round(at * 1000); ins.push(file); fl.push(`[${k}]${pre}aresample=48000,adelay=${ms}|${ms}[a${k}]`); };
web.scenes.forEach(sc => { let at = (webPart.starts[sc.id] ?? 0) + 0.3;
  sc.parts.forEach((p, i) => { if (p === 'clip') place(path.join(__dirname, '..', 'audio', 'n3.m4a'), at, `atrim=0:${sc.lens[i]},afade=t=in:d=0.2,afade=t=out:st=${sc.lens[i] - 0.6}:d=0.6,volume=0.9,`);
    else place(vo(p), at); at += sc.lens[i] + 0.25; }); });
place(vo('p1'), T1 + XF + 0.2); place(vo('w2'), T2 + XF + 0.3);
ff([...ins.flatMap(f => ['-i', f]), '-filter_complex', `${fl.join(';')};${ins.map((_, k) => `[a${k}]`).join('')}amix=inputs=${ins.length}:normalize=0,apad,atrim=0:${TOTAL},loudnorm=I=-16:TP=-1.5:LRA=11[out]`, '-map', '[out]', '-ac', '2', '-ar', '48000', path.join(OUT, 'mix.wav')]);
ff(['-i', path.join(OUT, 'video.mp4'), '-i', path.join(OUT, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', path.join(OUT, 'caretrail-demo-web.mp4')]);
console.log(`web part ${webPart.len.toFixed(1)}s · phone ${P.toFixed(1)}s · end ${E.toFixed(1)}s → demo/out-web/caretrail-demo-web.mp4 (${TOTAL}s)`);
