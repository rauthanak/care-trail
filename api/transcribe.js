// POST /api/transcribe — audio → transcript → takeaways + suggested record updates (family confirms before anything changes).
// Body: { audio: dataURL, filename, context: { doctor, specialty, date, today, medications: [{name, dose, frequency, status}], doctors: [] } }
const { call, chatJSON, parseDataUrl, guard, models, SAFETY } = require('./_openai');

const SYSTEM = `You turn a voice note about a doctor's visit into notes for the patient's family. The voice note is either from the doctor's office or a family member's recap recorded right after the visit. ${SAFETY}
Return JSON exactly in this shape:
{"takeaways":{"changed":"","next":"","watch":""},
 "visit":{"doctorComments":"","outcome":"","nextSteps":"","followUpDate":""},
 "medChanges":[{"name":"","change":"dose changed|started|stopped","newDose":"","frequency":"","reason":""}]}
- takeaways.changed: what changed (doses, new/stopped medicines, findings). next: what the family must do, with dates. watch: symptoms/numbers to watch and when to call. Max 2 short sentences each.
- visit.doctorComments: 2–4 sentences of what the doctor said. outcome: one line. nextSteps: one line.
- visit.followUpDate: YYYY-MM-DD only if the doctor gave a date for the next visit; resolve relative dates from the visit date. Otherwise "".
- medChanges: only changes the doctor actually made. name = medicine name only, no dose (use the name from the current list when it is the same medicine). newDose = strength only, e.g. "5mg". frequency = e.g. "Once daily in the morning". Empty array if none.
Write about the patient in the third person ("Her blood pressure…"), not to her. Use "" for anything not mentioned.`;

module.exports = async function handler(req, res) {
  if (!guard(req, res)) return;
  const { audio, filename = 'voice-note.webm', context = {} } = req.body || {};
  const a = parseDataUrl(audio);
  if (!a) return res.status(400).json({ error: 'Send audio as a base64 data URL.' });
  try {
    const form = new FormData();
    form.append('file', new Blob([Buffer.from(a.b64, 'base64')], { type: a.mime }), filename);
    form.append('model', models().transcribe);
    form.append('prompt', `Voice note about a doctor's visit${context.doctor ? ` with ${context.doctor}` : ''}${context.specialty ? ` (${context.specialty})` : ''}: from the doctor's office or a family member's recap.`);
    [...(context.medications || []).map(m => m.name), ...(context.doctors || [])].slice(0, 40).forEach(k => form.append('keywords', k));
    const { text: transcript = '' } = await call('/audio/transcriptions', { method: 'POST', body: form });

    // Dictation: a person speaking a note instead of typing it.
    if (req.body.mode === 'dictate') {
      if (!transcript.trim() || !context.kinds) return res.status(200).json({ transcript, text: transcript });
      const d = await chatJSON(`Tidy a spoken note from a family member about their parent's health into clear written text. Keep their meaning and facts; fix filler words and grammar; do not add anything. ${SAFETY}
Return JSON {"text":"","kind":""} where kind is one of: ${context.kinds.join(', ')}.`, transcript);
      return res.status(200).json({ transcript, text: d.text || transcript, kind: context.kinds.includes(d.kind) ? d.kind : '' });
    }

    let ai = {};
    if (transcript.trim()) {
      const meds = (context.medications || []).map(m => `- ${m.name} ${m.dose}, ${m.frequency} (${m.status})`).join('\n');
      ai = await chatJSON(SYSTEM, `Visit: ${context.doctor || 'unknown'} (${context.specialty || ''}) on ${context.date || 'unknown date'}. Today: ${context.today || ''}.\nCurrent medicines:\n${meds || '- none listed'}\n\nTranscript:\n${transcript}`);
    }
    const t = ai.takeaways || {}, v = ai.visit || {};
    res.status(200).json({
      transcript,
      takeaways: { changed: t.changed || '', next: t.next || '', watch: t.watch || '' },
      visit: { doctorComments: v.doctorComments || '', outcome: v.outcome || '', nextSteps: v.nextSteps || '', followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(v.followUpDate || '') ? v.followUpDate : '' },
      medChanges: Array.isArray(ai.medChanges) ? ai.medChanges.filter(c => c && c.name) : [],
      models: models()
    });
  } catch (e) { res.status(502).json({ error: e.message }); }
};
module.exports.config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };
