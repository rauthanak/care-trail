# CareTrail — Implementation plan v1 (Dec 11, 2026, 11:45 KST → 1:00 PM)

Files: index.html, styles.css, seed.js (data), app.js (state + router + views), audio/*.m4a.
- State: one object, seeded from seed.js, saved to localStorage; "Reset demo data" restores.
- Router: hash routes (#/, #/visit/:id, #/add, #/edit/:id, #/flags, #/packet, #/meds, #/docs, #/family, #/profile).
- Views: functions returning HTML strings; shared helpers (fmtDate, entry card, pill, docPaper).
- Flags: computed from state each render (rules F2a', F2b, F2c, F2d, F2e) + stored resolution status.

| Time | Step |
|---|---|
| 11:45–12:00 | seed.js + audio generation |
| 12:00–12:30 | Tier 1 views |
| 12:30–12:45 | Tier 2/3 views |
| 12:45–1:00 | Headless check (no console errors), acceptance pass, hand over folder |
