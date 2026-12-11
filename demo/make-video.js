// Builds demo/out/caretrail-demo.mp4 from the recorded frames (timeline.json) + voiceover clips + the doctor's real voice note.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const SHORT = process.env.CUT === 'short', OUT = path.join(__dirname, SHORT ? 'out-short' : 'out'), NAME = SHORT ? 'caretrail-demo-short.mp4' : 'caretrail-demo.mp4';
const { frames, scenes, end } = require(path.join(OUT, 'timeline.json'));
const t0 = frames[0].t, ff = args => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

// 1. Video: each frame shown until the next one arrives.
const list = frames.map((f, i) => `file '${f.f}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? end) - f.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f}'\n`;
fs.writeFileSync(path.join(OUT, 'frames.txt'), list);

// 2. Audio: each narration part placed at its scene's start (doctor clip in the visit scene).
const inputs = [], filters = [];
scenes.forEach(sc => {
  let at = sc.start - t0 + 0.3;
  sc.parts.forEach((p, i) => {
    const k = inputs.length, ms = Math.round(at * 1000);
    if (p === 'clip') { inputs.push(path.join(__dirname, '..', 'audio', 'n3.m4a')); filters.push(`[${k}]atrim=0:${sc.lens[i]},afade=t=in:d=0.2,afade=t=out:st=${sc.lens[i] - 0.6}:d=0.6,volume=0.9,adelay=${ms}|${ms}[a${k}]`); }
    else { inputs.push(path.join(OUT, 'vo', p + '.wav')); filters.push(`[${k}]aresample=48000,adelay=${ms}|${ms}[a${k}]`); }
    at += sc.lens[i] + 0.25;
  });
});
const total = (end - t0).toFixed(2);
ff([...inputs.flatMap(f => ['-i', f]), '-filter_complex', `${filters.join(';')};${inputs.map((_, k) => `[a${k}]`).join('')}amix=inputs=${inputs.length}:normalize=0,apad,atrim=0:${total},loudnorm=I=-16:TP=-1.5:LRA=11[out]`, '-map', '[out]', '-ac', '2', '-ar', '48000', path.join(OUT, 'mix.wav')]);

// 3. Mux.
ff(['-f', 'concat', '-safe', '0', '-i', path.join(OUT, 'frames.txt'), '-i', path.join(OUT, 'mix.wav'), '-vf', 'fps=30,scale=1440:900,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', path.join(OUT, NAME)]);
console.log(`wrote ${path.relative(process.cwd(), path.join(OUT, NAME))} (${total}s)`);
