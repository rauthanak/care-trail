# CareTrail — Spec v1.2 (Dec 11, 2026)

Base: spec v1.1. Changes:

1. **Server (Vercel function) for AI voice notes.** `POST /api/transcribe` takes the audio (recorded in-app or uploaded) and returns `{ transcript, takeaways: { changed, next, watch } }`.
   - Speech-to-text: OpenAI (`OPENAI_TRANSCRIBE_MODEL`, default `gpt-4o-transcribe`).
   - Takeaways: OpenAI chat model (`OPENAI_MODEL`, set in Vercel). The prompt only *summarises what the doctor said*. No advice, no diagnosis, nothing invented. Empty field if not mentioned.
   - Key: `OPENAI_API_KEY`, stored only in Vercel → Project → Settings → Environment Variables. Never sent to the browser or committed.
   - The family always reviews/edits the AI output before saving (human in the loop).
   - No key or no server (e.g. opened as plain static files) → the UI says so and falls back to manual entry. The demo never breaks.
   - Limit: audio up to ~3 MB (Vercel request limit 4.5 MB incl. base64 overhead) ≈ 3+ min of in-app recording.
   - Supersedes PRD v1.0 NG3 for voice notes only.
2. **Usability pass** (see design v2).
3. **Later (after pitch):** React + TypeScript UI port (spec v2.0).
