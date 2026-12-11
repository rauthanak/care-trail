# CareTrail — Design v2: usability pass (Dec 11, 2026)

Visual system from design v1 is kept. v2 fixes "not intuitive for a new user", using Don Norman's principles.

| Principle | Problem in v1 | Fix in v2 |
|---|---|---|
| Conceptual model | New user lands on a feed with no idea whose record it is or what to do | Dismissible welcome card: "This is Mum's shared health record" + 3 things you can do. "How it works" link in the header brings it back |
| Discoverability | Flags page only via a small "See all". Profile hidden behind the name card. Tabs are text-only and use jargon ("Packet", "Meds") | Tab bar with icons + plain labels (Timeline · Medicines · Documents · For doctors · Family). Explicit "View profile" button |
| Signifiers | Clickable rows look like static cards. Coloured dots mean nothing | Every tappable row has a chevron ›. Type icons (visit, lab, document, medicine, note) instead of dots. Primary/secondary buttons look different |
| Mapping | Filter chips don't match the feed colours. Documents appear twice (under the visit *and* as separate rows) | Chips carry the same icon/colour as entries. In "All", a visit row shows its attachments ("Voice note · 3 documents · 1 medicine change"); documents appear on their own only in "Labs & reports" |
| Feedback | `prompt()` dialogs; tablet count saves silently | Inline note field when resolving a flag; toast with **Undo** for done/snooze/delete; −/+ stepper with "Saved" toast |
| Constraints | Add-visit form shows every field, including after-visit ones for a future visit. Required fields not marked | "Has the visit happened?" Yes/No toggle shows after-visit fields only when Yes. Required fields marked *. Picking a known doctor fills specialty + clinic (recognition over recall) |
| Error prevention & recovery | Delete has confirm but no undo | Undo toast for delete, flag done, snooze |
| Hierarchy | Visit page buries the voice note under the details | Visit page: header → voice note & takeaways → doctor's notes → documents → medicine changes |
| Feedforward | Packet button gives no preview of what you'll get | Packet page lists the 6 sections before you create it |
| Visibility of system status | "Viewing as" shown as initials only | Header shows "David · Owner". AI transcription shows "Transcribing…" then "Review and edit, then save" |
