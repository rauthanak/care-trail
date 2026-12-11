# CareTrail — Spec v1.5 (Dec 11, 2026)

Base: spec v1.4. Changes (no clutter: each addition replaces or folds into an existing spot):
1. **Coming up** row at the top of the timeline: next scheduled visits, unbooked follow-ups, refill run-out dates (≤ 30 days). Max 4, tappable.
2. **Lab trend charts**: one-series line with shaded normal range for any test measured ≥ 2 times. Shown on trend flags, the lab document page, and the packet.
3. **Visit prep**: when adding an upcoming visit, "Suggested questions from the record" (open flags + recent medicine changes); tap to add.
4. **Medicines by time of day**: toggle List / Daily schedule (Morning · Midday · Evening · As needed), derived from frequency text.
5. **Speak instead of typing**: 🎤 Speak on the update box and the doctor's-comments field. `/api/transcribe` with `mode: "dictate"` returns a tidied note (+ update kind for updates).
6. **How it works** page (`#/how`): 5 steps with "try it" links + what CareTrail does not do. Header button opens it.
7. Newly saved entries scroll into view and briefly highlight.

## Addendum (12:45)
8. **Live captions while speaking/recording**: browser speech recognition (Chrome/Safari/Edge) fills the field as you talk; on Stop, OpenAI's version replaces it (more accurate, tidied, update kind picked). If AI fails, the live text is kept. Privacy note: Chrome's live recognition is processed by Google's speech service; Safari may process on-device. True streaming via OpenAI `gpt-live-transcribe` (realtime connection) is v2.
9. Home layout: patient strip → Needs attention | Coming up (side by side, first on screen) → timeline with a Find/Show/Add rail. Welcome is a one-line bar. Coming up is a calendar of dated items; items also flagged are marked in orange.

## Addendum (12:55) — Documents: trends
10. Documents page opens with **Trends**: one card per lab test measured ≥ 2 times across all reports (seeded + uploaded): latest value with High/Low/In range, direction vs previous reading, trend chart with normal range, link to latest report. Ordered out-of-range first. Derived from the record on every render, so each new lab upload revises the trends; cards affected by the newest upload get a "New result" badge and highlight. Non-numeric reports (imaging, ECG, prescriptions) have nothing to trend.

## Addendum (13:25) — Landing page
11. `#/welcome`: short landing page that sets the context before the product: promise, problem (scattered / forgotten / missed), what it does (4 steps), who it's for (anyone: a parent, a child, a partner, yourself), trust line, CTAs "Open the demo timeline" and "Watch the 3-minute demo" (→ How it works). First visit (no hash, not seen) lands here; the CareTrail logo always links here. Replaces the timeline's "New here?" bar.

## Addendum (14:10) — Voice notes without recording the doctor
12. Recording a consultation can require the doctor's consent (all-party consent in some places), so CareTrail does not ask people to record the doctor. A visit's voice note is either **(a) a voice note shared by the doctor's office** or **(b) the person's own recap, recorded right after the visit, while it's fresh**. UI: "Record a recap" / "Upload a voice note"; labels "From <doctor>'s office · added by <name>" or "Recap by <name>". AI prompts treat input as either. Seeded notes are office voice notes (`source: 'office'`). Storage key → `caretrail-v3`.
