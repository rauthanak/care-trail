// Shared OpenAI helpers for the Vercel functions. Files starting with "_" are not routes.
// The key is read from the environment (Vercel env vars / .env.local) and never sent to the browser.
const BASE = 'https://api.openai.com/v1';
const models = () => ({ transcribe: process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-transcribe', chat: process.env.OPENAI_MODEL || 'gpt-4.1' });

async function call(path, init) {
  const r = await fetch(BASE + path, { ...init, headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, ...(init.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error?.message || `OpenAI error ${r.status}`);
  return body;
}

// One chat call that must return a JSON object.
async function chatJSON(system, content) {
  const out = await call('/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: models().chat, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system }, { role: 'user', content }] })
  });
  return JSON.parse(out.choices?.[0]?.message?.content || '{}');
}

// Accepts parameters such as data:audio/webm;codecs=opus;base64,… (what Chrome's recorder produces).
const parseDataUrl = s => { const m = /^data:([^;,]+)[^,]*;base64,(.+)$/s.exec(s || ''); return m && { mime: m[1], b64: m[2] }; };

// Common guard: POST only, key configured. Returns false (and responds) when the request can't proceed.
function guard(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST' }); return false; }
  if (!process.env.OPENAI_API_KEY) { res.status(503).json({ error: 'AI is not configured yet (OPENAI_API_KEY missing).' }); return false; }
  return true;
}

const SAFETY = 'Only report what the source says. Never add advice, diagnoses or facts that are not in it. "Ask the doctor about …" is fine; telling the family what to take or do medically is not.';

module.exports = { call, chatJSON, parseDataUrl, guard, models, SAFETY };
