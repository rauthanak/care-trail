// POST /api/document — reads an uploaded lab report / prescription / scan (image or PDF) and returns structured data + a plain summary.
// Body: { file: dataURL, filename, context: { knownTests: [], priorResults: [{test, value, date}], medications: [] } }
const { chatJSON, parseDataUrl, guard, models, SAFETY } = require('./_openai');

const SYSTEM = `You read a medical document photo or PDF for the patient's family. ${SAFETY}
Return JSON exactly in this shape:
{"type":"Lab report|Prescription|Discharge summary|Imaging|Other","title":"","date":"","source":"",
 "results":[{"test":"","value":"","range":"","flag":""}],"items":[],"summary":"","ask":""}
- title: short, e.g. "HbA1c + lipid panel". date: YYYY-MM-DD of the report/collection, or "". source: lab, clinic or prescriber.
- results (lab reports only): every test row. value includes units. flag: "H" high, "L" low, "" normal — use the report's own flags/ranges.
  If a test is the same as one in the known test names, use that exact name.
- items (prescriptions only): one line per medicine, e.g. "Amlodipine 10mg — 1 daily — #90".
- summary: 2–3 plain-language sentences: what the document shows; for lab values that also appear in the earlier results, say how they moved (e.g. "HbA1c 7.6%, up from 7.4% in October").
- ask: one sentence of questions to ask the doctor, or "".
If the image is not a medical document, return type "Other" and explain in summary.`;

module.exports = async function handler(req, res) {
  if (!guard(req, res)) return;
  const { file, filename = 'document', context = {} } = req.body || {};
  const f = parseDataUrl(file);
  if (!f) return res.status(400).json({ error: 'Send the file as a base64 data URL.' });
  const part = f.mime === 'application/pdf'
    ? { type: 'file', file: { filename: filename.endsWith('.pdf') ? filename : filename + '.pdf', file_data: file } }
    : { type: 'image_url', image_url: { url: file } };
  const prior = (context.priorResults || []).map(r => `- ${r.test}: ${r.value} (${r.date})`).join('\n');
  try {
    const d = await chatJSON(SYSTEM, [
      { type: 'text', text: `Known test names: ${(context.knownTests || []).join(', ') || 'none'}\nEarlier results:\n${prior || '- none'}\nCurrent medicines: ${(context.medications || []).join(', ') || 'none'}` },
      part
    ]);
    const TYPES = ['Lab report', 'Prescription', 'Discharge summary', 'Imaging', 'Other'];
    res.status(200).json({
      type: TYPES.includes(d.type) ? d.type : 'Other', title: d.title || '', source: d.source || '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(d.date || '') ? d.date : '',
      results: (Array.isArray(d.results) ? d.results : []).filter(r => r && r.test).map(r => ({ test: r.test, value: r.value || '', range: r.range || '', flag: ['H', 'L'].includes(r.flag) ? r.flag : '' })),
      items: (Array.isArray(d.items) ? d.items : []).filter(Boolean).map(String),
      summary: d.summary || '', ask: d.ask || '', models: models()
    });
  } catch (e) { res.status(502).json({ error: e.message }); }
};
module.exports.config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };
