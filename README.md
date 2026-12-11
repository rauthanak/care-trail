# CareTrail

**One timeline for your parent's health.**

CareTrail is a shared, chronological record of an aging parent's health that the whole family can see and add to. It holds every doctor visit, lab result, prescription and the doctor's own words. It is not a chatbot, symptom checker or doctor directory. The record is the product.

> Team prototype for OIDD 6540 Product Management (Wharton WEMBA 51 Global). Pitch: Dec 11, 2026.
> **All data is fictional.** No real patient data, no accounts, no backend.

## Run it

There is no build step. It's static HTML, CSS and JS.

```bash
cd care-trail
python3 -m http.server 8000
# open http://localhost:8000
```

A plain static server runs everything except the AI features. The app tells the user and falls back to typing. To run with AI locally:

```bash
echo 'OPENAI_API_KEY=sk-...' > .env.local   # gitignored
node dev-server.js                          # http://localhost:3000 (static + /api/*), no dependencies
```

## Deploy (Vercel)

1. Vercel → **Add New → Project** → import `rauthanak/care-trail`. Framework preset: **Other**. No build command, no output directory.
2. **Settings → Environment Variables** (Production + Preview):

   | Name | Value | Required |
   |---|---|---|
   | `OPENAI_API_KEY` | your OpenAI key | yes, for AI voice notes |
   | `OPENAI_TRANSCRIBE_MODEL` | default `gpt-transcribe` | optional |
   | `OPENAI_MODEL` | model for the 3 takeaways, default `gpt-4.1` | optional |

3. **Redeploy** after adding variables (env vars apply only to new deployments).
4. Check: open the site in incognito → any visit → **Add voice note** → upload a short audio file → the transcript and takeaways fill in.

The key lives only in Vercel and is read only by `api/transcribe.js` on the server. It never reaches the browser or the repo. The URL must stay live until at least **Dec 31, 2026**.

## AI voice notes (`api/transcribe.js`)

`POST /api/transcribe` receives the recorded or uploaded audio as base64 (up to about 3 minutes, within Vercel's 4.5 MB request limit) and does two things:
1. **Speech to text** with OpenAI `gpt-transcribe`. It passes the parent's drug names and doctors' names as `keywords` so names like *amlodipine* come out right.
2. **Three takeaways** (What changed / What to do next / What to watch for) from an OpenAI chat model in JSON mode. The prompt only summarises what the doctor said: no advice, no diagnosis, and an empty field when something isn't mentioned.

3. **Suggested record updates** from the same transcript: doctor's comments, outcome, next steps, follow-up date, and medicine changes (dose changed / stopped / started, matched to the current list). Each one is shown with a tick box (old → new). Only the ticked ones are applied when the family saves, and Undo reverts them.

The family **reviews and edits** the AI output before saving. Saved notes show an "AI · reviewed" badge. If the server or key is missing, the UI says so and the family can type instead.

## AI document reading (`api/document.js`)

Uploading a photo or PDF of a lab report, prescription or scan sends it to an OpenAI vision model, which returns the type, title, date, source, **every lab result** (value, range, H/L flag) or prescription lines, a **plain-language summary that compares with earlier results**, and questions to ask the doctor. The form fills in for review. Saved results feed the flag rules, so a second abnormal value **raises a "Needs attention" flag automatically**. Lab tables show a "Last time" column. Shared helpers live in `api/_openai.js` (the leading underscore keeps it from becoming a route).

## What's in the demo

Margaret Thompson, 72, Plano TX (Type 2 diabetes, hypertension, knee osteoarthritis). Family: David (son, Chicago, Owner), Sarah (daughter, Austin, Contributor), Mark (son-in-law, Viewer). The data covers Sep–Dec 2026:

| | |
|---|---|
| Visits | 6 (primary care ×2, cardiology ×2, Quest lab draw, orthopedics) |
| Voice notes | 3, with real audio, transcript and three takeaways (What changed / What to do next / What to watch for) |
| Documents | 7 (2 lab reports, 3 prescriptions, ECG, knee X-ray), rendered in-app and stamped DEMO |
| Medications | 5 active, 1 stopped. Amlodipine 5mg → 10mg change is linked to the Sep 28 visit |
| Flags | 3 open (follow-up not booked · amlodipine refill ~5 days · HbA1c 7.1% → 7.4%), 1 resolved (potassium recheck) |

The app's "today" is fixed at **Dec 11, 2026** (`DEMO_TODAY` in `seed.js`), so the flags look the same whenever the URL is opened.

## Screens

| Route | Screen |
|---|---|
| `#/` | Timeline: welcome card (first visit), parent card, *Needs attention*, search, doctor filter, type chips, family notes, month-grouped feed. Visit rows show their attachments |
| `#/visit/:id` | Visit detail: voice notes first (play, 1x/1.5x, download, takeaways, transcript; record or upload with AI), visit notes, documents, medicine changes |
| `#/add`, `#/edit/:id` | Add or edit a visit. "Has it happened?" toggle shows after-visit fields only when needed. Picking a known doctor fills specialty and clinic |
| `#/flags` | Needs attention: mark done (inline note), snooze 7/30 days, Undo, resolved list |
| `#/meds` | Medicines: tablets-left stepper (−1 / +30 refill), days-left bar, what changed and why, stopped medicines |
| `#/docs`, `#/doc/:id` | Document library (type filter, sort) and document preview |
| `#/packet`, `#/packet/:id` | For doctors: second-opinion packet (6 sections listed up front), print / save as PDF, simulated share link, earlier packets |
| `#/family` | Members and roles, "viewing as" switcher, simulated invite link, last 10 activities |
| `#/profile` | Parent profile, summary counts, edit |

## How it works

- **`seed.js`**: all demo data, plus `DEMO_TODAY`.
- **`app.js`**: state saved in `localStorage` (key `caretrail-v1`), a hash router, and views written as functions that return HTML strings. Flags are computed from the record on every render:
  - follow-up overdue, or due within 60 days and not booked → **High**
  - refill ≤ 7 days left → **Medium**
  - the same lab test abnormal in the last two reports → **Medium**
  - completed visit with no summary → **Low**
  - no visit in 90+ days → **Low**
- **`styles.css`**: mobile-first styles plus a print stylesheet for the packet.
- **`api/`**: Vercel serverless functions: `transcribe.js` (voice notes), `document.js` (reports), `_openai.js` (shared helpers).
- **`dev-server.js`**: local server for testing the functions with `.env.local`.
- **`audio/`**: voice notes generated with macOS text-to-speech from the seeded transcripts.
- **Uploads**: images are compressed and stored as data URLs, so they survive a refresh. In-app recording uses `MediaRecorder` and needs HTTPS or localhost.
- **Reset demo data**: the button in the top banner restores the seed.

## Honest limits (say this in the pitch)

- The 3 seeded voice notes have **pre-written** transcripts and takeaways. New voice notes are transcribed and summarised by AI **when the Vercel key is set**.
- No hospital, lab or EHR integration, OCR, reminders, accounts or payments. Invite and share links are simulated.
- Data lives in one browser's `localStorage`. Nothing is synced between devices.
- No HIPAA compliance claims. Compliance is a v2 workstream.

## Docs

- Specs: `docs/specifications/spec-v1.1.md` (seed fixes, demo clock, scope) → `spec-v1.2.md` (AI server) → `spec-v1.3.md` (AI suggestions + document reading)
- Design: `docs/design/design-v1.md` (visual direction) → `design-v2.md` (usability pass, Don Norman principles) → `design-v3.md` (desktop layout, timeline rail, AI review pattern)
- Plans: `docs/implementation-plan/plan-v1.md` → `plan-v2.md` → `plan-v3.md`. **Next:** React + TypeScript port after the pitch.
