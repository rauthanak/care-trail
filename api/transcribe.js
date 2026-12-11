// Vercel serverless function: POST /api/transcribe
// Body (JSON): { audio: "data:audio/...;base64,...", filename, context: { doctor, specialty, date, medications: [], doctors: [] } }
// Returns: { transcript, takeaways: { changed, next, watch } }
// The OpenAI key lives only in Vercel env vars (OPENAI_API_KEY) and never reaches the browser.

const TRANSCRIBE_MODEL = process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-transcribe';
const SUMMARY_MODEL = process.env.OPENAI_MODEL || 'gpt-4.1';
const OPENAI = 'https://api.openai.com/v1';

const SYSTEM = `You summarise a recording of a doctor's consultation for the patient's family.
Return JSON: {"changed": string, "next": string, "watch": string}.
- changed: what changed at this visit (doses, new or stopped medicines, new findings).
- next: what the family must do next, with dates if the doctor gave them.
- watch: symptoms or numbers the doctor said to watch for, and when to call.
Rules: use only what is said in the transcript. Never add advice, diagnoses or facts that are not in it.
If something is not mentioned, use an empty string. Plain language, at most 2 short sentences per field.`;

async function openai(path, init) {
  const r = await fetch(OPENAI + path, { ...init, headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, ...(init.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error?.message || `OpenAI error ${r.status}`);
  return body;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'AI transcription is not configured yet (OPENAI_API_KEY missing).' });

  const { audio, filename = 'voice-note.webm', context = {} } = req.body || {};
  const m = /^data:([^;]+);base64,(.+)$/.exec(audio || '');
  if (!m) return res.status(400).json({ error: 'Send audio as a base64 data URL.' });

  try {
    // 1. Speech to text
    const form = new FormData();
    form.append('file', new Blob([Buffer.from(m[2], 'base64')], { type: m[1] }), filename);
    form.append('model', TRANSCRIBE_MODEL);
    form.append('prompt', `Doctor's consultation${context.doctor ? ` with ${context.doctor}` : ''}${context.specialty ? ` (${context.specialty})` : ''} about an elderly patient.`);
    [...(context.medications || []), ...(context.doctors || [])].slice(0, 40).forEach(k => form.append('keywords', k));
    const { text: transcript = '' } = await openai('/audio/transcriptions', { method: 'POST', body: form });

    // 2. Three takeaways (summary only — no advice)
    let takeaways = { changed: '', next: '', watch: '' };
    if (transcript.trim()) {
      const out = await openai('/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: SUMMARY_MODEL,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: `Visit: ${context.doctor || 'unknown doctor'}, ${context.specialty || ''}, ${context.date || ''}.\nTranscript:\n${transcript}` }
          ]
        })
      });
      const parsed = JSON.parse(out.choices?.[0]?.message?.content || '{}');
      takeaways = { changed: parsed.changed || '', next: parsed.next || '', watch: parsed.watch || '' };
    }
    res.status(200).json({ transcript, takeaways, models: { transcribe: TRANSCRIBE_MODEL, summary: SUMMARY_MODEL } });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};

// Allow base64 audio up to Vercel's request limit.
module.exports.config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };
