# CareTrail — Spec v1.4 (Dec 11, 2026)

Base: spec v1.3. Changes:

1. **Consent-based sharing (replaces "the whole family can see").** The parent (the subject of the record) owns it and decides who has access. Wording everywhere: "Margaret decides who can see her timeline."
   - Access levels: **Owner** (the patient), **Full access** (can add and manage sharing, granted by the owner, e.g. a son acting for her), **Can add** (add visits, updates, documents, voice notes), **View only**.
   - Optional **access end date** (e.g. 30 days for a doctor). Expired access shows as "Access ended" and the person no longer counts as having access.
   - Sharing page (replaces Family): who has access, level, granted by + since, end date. Owner / Full access can **invite** (name, relationship, email or phone, level, end date → invite link, simulated), **change level**, **remove access** (confirm + Undo), **cancel a pending invite**.
   - Every access change is logged in the activity list (audit trail).
   - Doctors get a read-only packet link (For doctors page); the Sharing page points there.
2. **"Family note" → typed "Update".** Each update has a kind: Symptom, Appointment or call, Medicine pickup, Test result, Other. Timeline title shows the kind ("Symptom", "Test result"); filter chip "Updates".
3. Seed: Margaret added as Owner; David Full access, Sarah Can add, Mark View only; Dr. Sarah Mitchell View only until Jan 10, 2027; one pending invite (Emma, granddaughter). Storage key bumped to `caretrail-v2` so the new seed loads.
