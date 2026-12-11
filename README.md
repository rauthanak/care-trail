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

Opening `index.html` directly also works for everything except audio download in some browsers.

## Deploy

Upload the folder as-is to any static host (Vercel, Netlify Drop, GitHub Pages). Leave out `docs/` if you want, since the app doesn't need it. The URL must stay live until at least **Dec 31, 2026**.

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
| `#/` | Timeline: parent card, *Needs attention*, search, doctor filter, type chips, family notes, month-grouped feed |
| `#/visit/:id` | Visit detail: comments, outcome, follow-up, voice notes (play, 1x/1.5x, download), documents, medication changes |
| `#/add`, `#/edit/:id` | Add or edit a visit, with an optional medication dose change |
| `#/flags` | Needs attention: mark done (with note), snooze 7/30 days, resolved list |
| `#/meds` | Active meds with refill bar and editable tablet count, change history, stopped meds |
| `#/docs`, `#/doc/:id` | Document library (type filter, sort) and document preview |
| `#/packet`, `#/packet/:id` | Second-opinion packet (6 sections), print / save as PDF, simulated share link, history |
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
- **`audio/`**: voice notes generated with macOS text-to-speech from the seeded transcripts.
- **Uploads**: images are compressed and stored as data URLs, so they survive a refresh. In-app recording uses `MediaRecorder` and needs HTTPS or localhost.
- **Reset demo data**: the button in the top banner restores the seed.

## Honest limits (say this in the pitch)

- Transcripts and takeaways are **pre-written demo text**. Live transcription and AI takeaways are planned for v2.
- No hospital, lab or EHR integration, OCR, reminders, accounts or payments. Invite and share links are simulated.
- Data lives in one browser's `localStorage`. Nothing is synced between devices.
- No HIPAA compliance claims. Compliance is a v2 workstream.

## Docs

- `docs/specifications/spec-v1.1.md`: changes from PRD v1.0 (fixed demo date, seed-data fixes, scope tiers)
- `docs/design/design-v1.md`: two visual directions and the one chosen
- `docs/implementation-plan/plan-v1.md`: build plan and timeline
