# CareTrail — Design v1 (Dec 11, 2026)

## Directions considered
- **A — "Family record" (CHOSEN):** warm off-white paper background, deep teal accent, serif headings (Georgia) + system sans body. Feels like a trusted file, not a tech toy. Reads well on a projector.
- **B — "Clinical app":** white + bright blue, all-sans, card-heavy. Familiar but generic; looks like every health portal.

## Chosen system (A)
- Colours: bg #f7f4ee, surface #fff, ink #1f2a2e, muted #6b7478, accent #1f6f6b, high #b42318, medium #b54708, low #475467.
- Type: headings Georgia; body system-ui 15px; touch targets ≥44px.
- Layout: mobile-first single column, max-width 720px centred on laptop; bottom tab bar (Timeline | Meds | Docs | Packet | Family); floating "+ Add visit".
- Timeline: month headers, entries with type icon (emoji-free coloured dot + label), "Added by X · date".
- Needs attention: pinned card at top, severity pill + one line + action.
- Visit: header block, voice note card (audio player, 1x/1.5x, transcript, 3 takeaways: What changed / What to do next / What to watch for), documents, med changes.
- Packet: plain white document, print stylesheet hides app chrome.
- Demo banner: "Demo data — fictional parent". Footer privacy note per NFR-6.
