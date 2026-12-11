# CareTrail — Spec v1.1 (Dec 11, 2026)

Base: PRD v1.0 (Dec 11, 2026, pasted by the team). v1.1 = v1.0 + the changes below. Everything not listed is unchanged.

## Changes from v1.0
1. **Demo clock fixed at Dec 11, 2026.** All flags/"days left" computed against this date so the URL looks identical through Dec 31.
2. **Flag (a) reworded:** High — "Cardiology follow-up due Jan 20, 2027 — not booked". New rule F2a': follow-up date within 60 days and no Scheduled visit on/after it → High (overdue follow-up stays High too).
3. **Potassium:** flagged low at Oct 30 visit; recheck labs Nov 13 (normal) → resolved flag (d) dated Nov 13.
4. **HbA1c trend:** Sep 28 lab report HbA1c 7.1%; Oct 15 lab report HbA1c 7.4% → flag (c).
5. **Pantoprazole** stop (Nov 2) linked to Oct 30 visit (decided there, stopped after course finished).
6. **Voice notes:** real audio generated with macOS TTS from the seeded transcripts; durations are the real audio length (~1 min each), not 2:40/3:15/4:05.
7. **Seeded documents** render in-app as "paper" previews from structured seed data (labelled DEMO). Uploaded images stored as compressed data URLs.
8. **Stack:** plain HTML/CSS/JS, no build step (folder deploys anywhere as static files).
9. **Scope for the 1:00 PM cut-off:** Tier 1 = S1 Timeline, S2 Visit (voice note inline, replaces S4), S3 Add visit, S7 Flags, S8 Packet. Tier 2 = S6 Medications, S5 Documents, search/filters. Tier 3 = S9 Family, S10 Profile (simple), snooze, packet history.
10. Seeded labs: Sep 28 (cardiology bloods), Oct 15 (Quest HbA1c+lipids). Documents total 7: 2 lab reports, 3 prescriptions, 1 ECG, 1 knee X-ray.
