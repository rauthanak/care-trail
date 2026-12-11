# CareTrail — Design v6: one Add, speak first (Dec 11, 2026)
Problem: two add buttons (Add visit, Add update) in different places; the update form inside the filter rail looked bolted on; visit form is long.
- One **+ Add** (header on desktop, floating button on phone, timeline header) → overlay (native <dialog>; Esc closes) with three choices: **Update**, **Doctor visit**, Report or prescription.
- **Speak first** in both overlays: a large "Tap and speak" button. Live captions while talking; every ~2 s of new speech the text goes to `/api/extract`, which fills the short form fields at run time. On Stop: OpenAI transcription of the full audio → final extraction.
- Short visit form: Happened / Upcoming, Doctor, Date, What the doctor said (or Questions to ask, for upcoming), Next appointment; specialty/clinic auto-filled from known doctors. Medicine changes appear as ticked suggestions. "More details" → full form.
- Fields the person edits are never overwritten by AI (user stays in control). Typing instead of speaking works the same: AI fills fields when the typed description is finished.
- Removed: Add update from the filter rail.
