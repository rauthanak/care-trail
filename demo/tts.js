// Generates the voiceover with OpenAI text-to-speech (key from .env.local). Usage: [CUT=short|phone] node demo/tts.js
const fs = require('fs'), path = require('path');
process.loadEnvFile(path.join(__dirname, '..', '.env.local'));
const CUT = process.env.CUT || '', lines = require(CUT ? `./narration-${CUT}.json` : './narration.json'), out = path.join(__dirname, CUT ? `out-${CUT}` : 'out', 'vo');
const INSTRUCTIONS = `Voice: a warm, friendly founder casually walking a friend through their product. Natural and human, relaxed but with energy; a light smile in the voice.
Pacing: conversational and fairly brisk, with short natural pauses between sentences. Not salesy, not announcer-like, not robotic.`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await Promise.all(lines.map(async l => {
    const r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: process.env.VOICE || 'marin', input: l.text, instructions: INSTRUCTIONS, response_format: 'wav' }) });
    if (!r.ok) throw new Error(l.id + ': ' + (await r.text()));
    fs.writeFileSync(path.join(out, l.id + '.wav'), Buffer.from(await r.arrayBuffer()));
    console.log('ok', l.id);
  }));
})().catch(e => { console.error(e.message); process.exit(1); });
