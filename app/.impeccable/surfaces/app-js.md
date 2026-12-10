---
version: 1
slug: "app-js"
primary_target: "App.js"
related_targets: ["components"]
---

# Surface: Posely app (Home + Camera flow)

Scope: the whole two-screen Expo app. Mode: Operate. Platform: adaptive (iOS + Android, HIG/Material structure, brand through tint, type, motion).
Audience/job: one person posing for their own photo, phone propped or held by a friend, reading the screen from 1-3 m. Task: take a photo, get three poses, line up with the drawn outline, shoot.
Constraints: suggestions are stick figures only (no reference photos exist); photo goes to the user's own server; server URL from EXPO_PUBLIC_API_URL.
Unattended run: no owner interview; assigned direction built without a decision round. Code-led (no image generation recorded).

## Direction contract

THESIS: Posely is a photo booth you carry: the booth's instruction plate, countdown and strip of frames, rebuilt as the app's own grammar. Refuses the category default of a generic camera app with a floating purple FAB and a modal comparing two photos.

OWN-WORLD: Booth curtain violet field (from the hackathon logo) on Home; viewfinder in ink-black chrome. One flash-amber tint for primary action and the suggestion figure. Limbs bilateral: person's left in amber, right in cyan, torso in flash white, every stroke with a dark under-stroke so it reads over any scene. Condensed signage caps (Big Shoulders) for the name, step numerals and countdown only; system face for everything else. Frames are booth-strip cells with square-cornered white borders.

STORY: Visitor understands in one glance that the app draws a pose on their body; believes their photo goes only to their own server; taps Start, shoots, steps through three frames, matches, shoots again.

FIRST VIEWPORT: Home: violet field, "POSELY" in tall signage caps top-left, a three-frame booth strip of real library poses filling the middle third, an enamel instruction plate with three numbered steps, a full-width amber "Start posing" button at the bottom inside the safe area, server status line under it. Camera: full-bleed viewfinder, slim top chrome (close, timer, flip), bottom chrome with shutter centred and, after a shot, the three-frame strip.

FORM: photo-booth strip and instruction plate; position 4 on own grounded list; seed key be3ec5bc. Raise from labanotation (declined): bilateral limb encoding, left and right always distinct. Raise from ticket wallet (declined): states stamp in place, nothing disappears into modals.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
