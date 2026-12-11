# CareTrail — Spec v1.3 (Dec 11, 2026)

Base: spec v1.2. Changes:

1. **AI after transcription → suggested record updates.** `/api/transcribe` also returns structured suggestions from the transcript:
   - visit fields: doctor's comments, outcome, next steps, follow-up date (ISO);
   - medicine changes: `{ name, change: started|stopped|dose changed, newDose, reason }`, matched against current medicines.
   The family sees each suggestion with a checkbox (pre-ticked) and an "Apply" on save. Nothing changes the record without a person confirming.
2. **AI reads uploaded documents** (`POST /api/document`, image or PDF): returns type, title, date, source, lab results `[{ test, value, range, flag H/L/'' }]` or prescription items, and a plain-language summary that compares with earlier results the client sends. The family reviews it before saving. Extracted lab results feed the existing flag rules (e.g. "abnormal twice" trends), so **an upload can raise a flag automatically**.
3. Shared OpenAI helper `api/_openai.js` (underscore = not a route). Models via env (`OPENAI_TRANSCRIBE_MODEL`, `OPENAI_MODEL`).
4. `dev-server.js`: zero-dependency local server (static files + `/api/*`), loads `.env.local`. For local testing only.
5. Safety: the AI only reports what the audio/document says. No advice, no diagnosis. Wording: "Ask the doctor about…" is allowed; "you should take…" is not.
