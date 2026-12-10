# Product

<!-- impeccable:product-schema 1 -->

> Written during the December 2026 revival without a live interview: the
> owner was not available. Facts marked *(inferred)* come from the repository
> and the revival spec (`_specs/Posely.md`), not from the owner. Confirm or
> correct them.

## Platform

adaptive

## Users

- One person who wants a better photo of themselves, holding the phone or
  propping it up and stepping back into frame, or a friend taking the photo
  for them. *(inferred from the app's single camera flow)*
- They are standing, often outdoors or at an event, glancing at the screen
  from one to three metres away. Text and controls on the camera screen must
  read at that distance and in daylight. *(inferred)*

## Product Purpose

Posely takes a photo of a person, finds the body pose, and suggests a pose
from a library of 895 reference poses. The suggestion is drawn as a stick
figure over the live camera so the person can line their body up with it and
take the shot. Success is a person matching a suggested pose in a few seconds
without reading instructions.

## Positioning

The suggestion is drawn on top of the live viewfinder, sized and placed on
the person's own body, instead of being shown as a separate example photo.

## Operating Context

- The phone app (Expo / React Native) sends the photo to a small Flask server
  the user runs on their own computer on the same Wi-Fi network. There is no
  hosted backend.
- One round trip per photo; detection takes well under a second on a laptop.
  Network to the laptop is the slow, fragile part.

## Capabilities and Constraints

- Detects 13 body landmarks (nose, shoulders, elbows, wrists, hips, knees,
  ankles) with MediaPipe; returns the 3 nearest library poses.
- "Nearest" means closest to the pose the person is already in. Whether it
  should suggest something deliberately different is an open owner decision.
- No reference photos: they were scraped from Unsplash and never committed.
  The app can show only stick figures, never the source images.
- Photos are uploaded to the user's own server; nothing is processed on the
  device and nothing is stored. The app must not claim on-device processing.
- No accounts, no history, no feedback loop.
- Undecided: the hackathon Home screen had a male/female picker that never
  worked; it is removed by default (the library has no gender labels).

## Brand Commitments

- Name: Posely (one spelling; not PoseLY or POSELY).
- Existing assets: `../logo.png` (hackathon logo) and the purple used in the
  hackathon UI. Neither was confirmed as binding. *(inferred)*

## Evidence on Hand

- The 895-pose library (`../api/data/`), real landmarks only.
- No user photos, testimonials, metrics or store listings. Do not invent them.

## Product Principles

1. The viewfinder is the product. Everything else gets out of its way.
2. Readable from a step back: big, high-contrast guidance over any scene.
3. Say plainly what happens to the photo (it goes to your own server).
4. Every failure says what went wrong and what to do next.

## Accessibility & Inclusion

- Every control has a screen-reader label; text follows the system font size.
- The overlay must stay legible over bright, dark and busy camera scenes.
