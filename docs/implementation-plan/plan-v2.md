# CareTrail — Implementation plan v2 (Dec 11, 2026, 11:58 → 1:00 PM)

Keeps the vanilla JS app (tested) and adds a server + usability pass. React + TS port is plan v3 (after pitch).

| Time | Step |
|---|---|
| 12:00–12:15 | `api/transcribe.js` (Vercel Node function, CommonJS, no deps; fetch → OpenAI). `vercel.json` not needed |
| 12:15–12:45 | app.js/styles.css usability pass (design v2) + voice-note form calls `/api/transcribe` and pre-fills transcript + takeaways for review |
| 12:45–12:55 | Smoke test (headless Chrome), handler unit check with mock req/res (no key → 503), README update, commit + push |
| Owner action | Vercel: import GitHub repo → add `OPENAI_API_KEY` (and `OPENAI_MODEL`) env vars → redeploy |
