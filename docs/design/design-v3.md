# CareTrail — Design v3: layout + AI review (Dec 11, 2026)

Keeps the visual language of v1/v2. Fixes wasted space and adds AI review patterns.

## Layout (use the real estate)
- **≥ 1024px (laptop/projector): two columns.** Left (sticky, 340px): compact parent card, Needs attention, quick actions. Right: timeline. Navigation moves to the **top bar** (bottom tabs are a phone pattern).
- **Visit page ≥ 1024px:** left = voice note (player, takeaways, transcript); right = visit facts, documents, medicine changes.
- **Phone:** single column, bottom tabs. Compact parent card (one row + stat chips), welcome card collapses to one line once dismissed.
- **Timeline as a rail:** date on the left, a vertical line through the icons. Shows chronology at a glance (mapping) and cuts card padding.

## AI review pattern (consistent for voice notes and documents)
1. Add the input (record/upload) →
2. Visible progress: "AI is reading…" (system status) →
3. **Review panel**: what AI found, each suggested change as a ticked checkbox with old → new (user control, error prevention) →
4. One primary button: "Save" / "Save and apply N updates" (feedback states the consequence) →
5. Toast with Undo (recovery).
AI content is labelled "AI · reviewed by <name>" (trust and provenance).

## Norman checklist for v3
Discoverability: top nav on desktop, AI hints next to upload ("AI will read it"). Feedback: progress + result counts. Constraints: only matching medicines can be changed. Mapping: timeline rail. Consistency: the same review panel for audio and documents. Conceptual model: "AI suggests, family confirms".
