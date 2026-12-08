# Poster redesign, Option B (2026-12-08)

Source of truth for the look: the approved prototype, Option B (canvas https://claude.ai/artifact/P6k48ixhTh8dx2Cn2jvqXN, local file `/private/tmp/claude-501/s/343369275548/scratchpad/proto/b/index.html`, screenshots in `proto/b/shots/`). It came out of three design critiques plus a recruiter and a code review.

## Confirmed decisions (Meinard, 2026-12-08)

- Build Option B.
- Email stays `jobga1234@gmail.com` (no new address).
- Contact opens with "Let's build the next one." in poster type; the email sits at heading size.
- Keep the live R3F Stack in the hero, restyled matte (quiet, in the palette, no neon glow), placed behind the shoulders as in B.
- Re-cut the portrait with `scripts/lift-subject.swift` from `~/Documents/Images/IMG_3262.JPG`: cleaner edge, school ID badge blurred or removed. Meinard approves the new cutout before it replaces `public/me.png`.

## Scope

1. Hero: B's composition. "Meinard / Ga" masthead left, portrait right, Stack behind the shoulders, role and availability line plus "See selected work" / "Download CV" under the name, ruled credits line along the bottom ("Based in Cavite, Philippines (GMT+8)", "Software Developer Intern, Tito Solutions", "BSIT, graduating March 2027"). Close the ~160px desktop gap between the buttons and the credits line. Dark-mode rim becomes a faint warm edge, not a teal halo. The opening animation, skip, reduced-motion and still fallbacks keep working; the still images get the same matte treatment.
2. Selected work: featured panels alternate sides; the ruled "More projects" list stays.
3. Experience: the 290+ / 100+ numbers in one intro sentence; Ticketo leads with a wide readable screenshot and its 4s → 0 and ~50× figures in a small ruled list; T201 HRIS and Tito Awards in two columns below.
4. One ground colour for every section; Contact is the only surface block.
5. About: small grayscale face crop of `me-portrait.jpg` in a byline, bio, ruled skills list.
6. Education: one compact ruled row.
7. Contact: as above, plus Copy email, Download CV, LinkedIn, GitHub.
8. Footer: "© 2026 Meinard Ga" and "Back to top"; no giant wordmark.
9. Nav: one row at 320–390 (already fixed in 0.14.1).

## Out of scope

Case-study pages (except shared Nav/Footer), new copy beyond the Contact line and the credits line, the CSP and Hero test-prop items.

## Version

The 0.14.1 design fixes (uncommitted) and this redesign ship on one branch, so the bump is raised once: 0.14.0 → 0.15.0 in `package.json`. Suggested branch: `feat/v0-15-poster-redesign`.
