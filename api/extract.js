// POST /api/extract — turns what a person said or typed into structured fields (called while they speak and once at the end).
// Body: { text, type: 'update' | 'visit', context: { today, kinds: [], doctors: [{name, specialty, clinic}], medications: [{name, dose}] } }
const { chatJSON, guard, SAFETY } = require('./_openai');

const VISIT = `A family member describes a doctor's visit for their elderly parent, in their own words. The visit may have happened or may be coming up. ${SAFETY}
Return JSON exactly: {"doctorName":"","specialty":"","clinic":"","date":"","status":"","purpose":"","doctorComments":"","outcome":"","nextSteps":"","followUpDate":"","questions":[],"medChanges":[{"name":"","change":"dose changed|started|stopped","newDose":"","frequency":"","reason":""}]}
- status: "Completed" if it already happened, "Scheduled" if it is upcoming, "" if unclear.
- date / followUpDate: YYYY-MM-DD; resolve relative dates ("yesterday", "next Tuesday", "on the 20th") from today's date.
- If the doctor matches a known doctor, use that exact name, specialty and clinic.
- doctorComments: what the doctor said, third person ("Her blood pressure…"), 1–3 sentences. outcome: one line. nextSteps: one line.
- questions: only for upcoming visits, questions the family wants to ask.
- medChanges: only changes the doctor made; name without dose; newDose = strength only.
The text may be cut off mid-sentence (it is being spoken live): extract what is there. Use "" or [] for anything not mentioned.`;

module.exports = async function handler(req, res) {
  if (!guard(req, res)) return;
  const { text = '', type = 'update', context = {} } = req.body || {};
  if (!text.trim()) return res.status(200).json({});
  try {
    if (type === 'update') {
      const kinds = context.kinds || ['Symptom', 'Appointment or call', 'Medicine pickup', 'Test result', 'Other'];
      const d = await chatJSON(`Tidy a note a family member said or typed about their parent's health into clear written text. Keep their meaning and facts; remove filler words; do not add anything. ${SAFETY}
Return JSON {"text":"","kind":""}, kind one of: ${kinds.join(', ')}.`, text);
      return res.status(200).json({ text: d.text || text, kind: kinds.includes(d.kind) ? d.kind : '' });
    }
    const docs = (context.doctors || []).map(d => `- ${d.name} (${d.specialty}, ${d.clinic})`).join('\n');
    const meds = (context.medications || []).map(m => `- ${m.name} ${m.dose || ''}`).join('\n');
    const d = await chatJSON(VISIT, `Today: ${context.today}\nKnown doctors:\n${docs || '- none'}\nCurrent medicines:\n${meds || '- none'}\n\nWhat they said:\n${text}`);
    const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
    res.status(200).json({
      doctorName: d.doctorName || '', specialty: d.specialty || '', clinic: d.clinic || '', date: iso(d.date),
      status: ['Completed', 'Scheduled'].includes(d.status) ? d.status : '', purpose: d.purpose || '',
      doctorComments: d.doctorComments || '', outcome: d.outcome || '', nextSteps: d.nextSteps || '', followUpDate: iso(d.followUpDate),
      questions: (Array.isArray(d.questions) ? d.questions : []).filter(Boolean).map(String),
      medChanges: (Array.isArray(d.medChanges) ? d.medChanges : []).filter(c => c && c.name)
    });
  } catch (e) { res.status(502).json({ error: e.message }); }
};
