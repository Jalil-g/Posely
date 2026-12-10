---
name: Posely
description: A photo booth you carry; the suggested pose is drawn on your body over the live camera.
colors:
  violet-950: "#1A0638"
  violet-900: "#2A0B5C"
  violet-800: "#3B1185"
  violet-700: "#4E19AD"
  violet-200: "#D9CCFF"
  violet-100: "#EEE8FF"
  amber-400: "#FFB21A"
  amber-300: "#FFC94D"
  amber-950: "#2B1A00"
  cyan-300: "#4FE3F0"
  white: "#FFFFFF"
  ink: "#0B0B10"
  ink-700: "#24242E"
  coral-300: "#FF8A7A"
  coral-900: "#4A0F08"
typography:
  display:
    fontFamily: "BigShoulders_800ExtraBold"
    fontSize: "64px"
    lineHeight: 1
    letterSpacing: "1px"
  countdown:
    fontFamily: "BigShoulders_800ExtraBold"
    fontSize: "180px"
  step-number:
    fontFamily: "BigShoulders_800ExtraBold"
    fontSize: "28px"
  title:
    fontFamily: "system"
    fontSize: "22px"
    fontWeight: 700
  headline:
    fontFamily: "system"
    fontSize: "17px"
    fontWeight: 600
  body:
    fontFamily: "system"
    fontSize: "17px"
    lineHeight: "24px"
  callout:
    fontFamily: "system"
    fontSize: "15px"
    lineHeight: "20px"
  label:
    fontFamily: "system"
    fontSize: "13px"
    fontWeight: 600
rounded:
  sm: "6px"
  md: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  xxxl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.amber-400}"
    textColor: "{colors.amber-950}"
    rounded: "{rounded.md}"
    height: "56px"
  button-primary-pressed:
    backgroundColor: "{colors.amber-300}"
  icon-button-chrome:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    size: "48px"
  instruction-plate:
    backgroundColor: "{colors.violet-100}"
    textColor: "{colors.violet-950}"
    padding: "16px"
  booth-strip:
    backgroundColor: "{colors.white}"
    rounded: "0px"
    padding: "6px"
  booth-frame:
    backgroundColor: "{colors.violet-700}"
    rounded: "0px"
  error-card:
    backgroundColor: "{colors.coral-900}"
    textColor: "{colors.white}"
    rounded: "{rounded.md}"
    padding: "12px"
  shutter:
    backgroundColor: "{colors.white}"
    size: "76px"
---

# Posely design

Source of truth for values is `src/theme.js`; this file describes it. Screens
never contain raw colour values.

## Overview

A photo booth you carry. Home is the outside of the booth: a violet curtain
field, the name in tall signage capitals, a strip of three real library
poses in white-bordered frames, and an instruction plate with three numbered
steps. The camera is the inside: the viewfinder fills the screen and the
chrome is ink black, as in every camera app, because the photo is the
content. Mode is Operate: expression never gets in the way of taking the
photo.

## Colors

- **Violet** (`violet-800` light, `violet-950` dark) owns the Home screen
  field. It comes from the hackathon logo. `violet-700`/`violet-900` raise
  the booth frames; `violet-100`/`violet-900` are the instruction plate.
- **Amber** (`amber-400`) is the one tint: the primary button, the selected
  booth frame, an active self-timer. It is also the colour of the person's
  **left** limbs in a pose figure.
- **Cyan** (`cyan-300`) is only ever the person's **right** limbs. Torso and
  head are white. Every figure stroke sits on a dark under-stroke
  (`rgba(0,0,0,0.55)`) so it reads over bright, dark and busy scenes.
- **Ink** (`ink`, raised controls `ink-700`) is the camera chrome.
- **Coral** is errors only: `coral-900` card, `coral-300` icon.

All text pairs meet 4.5:1 or better. Home follows the system appearance; the
camera is always dark.

## Typography

System face (SF Pro / Roboto) for everything a user reads or taps, so it
follows Dynamic Type and font scale. Big Shoulders ExtraBold (SIL OFL, only
this weight is bundled) is the booth signage: the name, step numerals and the
countdown digits, nothing else. Display roles cap font scaling
(`maxFontSizeMultiplier` 1 to 1.3) so they cannot overflow; body roles scale
freely. Use the `AppText` component with a `role`.

## Layout

Phone: Home scrolls inside the safe area with a 24 px gutter and a column of
at most 560 px; the primary button is pinned to the bottom for thumb reach.
From 700 px wide the button sits under the content and the column centres
vertically. Camera: the viewfinder is a 3:4 box (the photo's own shape) fitted between
the top chrome (close, hide-suggestion, timer, flip, then the hint in the
title role) and the bottom chrome (a reserved slot holding the strip, an
error card or a one-line prompt; then legend, shutter). No control ever sits
on the picture, so no stroke of the figure is hidden. Strip frames scale with
width between 40 and 80 px; below 700 px tall the chrome tightens. On short
Home screens the frames go squat, the name shrinks to 48, and a line above
the pinned footer marks that the steps continue below. Portrait only.

## Elevation & Depth

Flat. Depth comes only from the white booth band around the frames and the
black chrome around the viewfinder. No drop shadows except the text shadow on countdown digits.

## Shapes

Booth frames and the instruction plate are square-cornered, like a print.
Buttons and the error card use 12 px corners; chrome buttons and the hint
pill are pills; the shutter is a ring around a disc.

## Components

- `PoseFigure`: stick figure in view coordinates, bilateral colours on a dark
  under-stroke.
- `BoothStrip`: one continuous white band with square frames set into it;
  with `onSelect` the frames are tabs, the selected one gets an amber inner
  border and the rest dim to 50%.
- `PrimaryButton`, `TextButton`, `IconButton` in `src/components/ui.js`:
  every one has an accessibility label; touch targets are at least 48.
- Error card: icon, title naming the problem, body naming the fix, dismiss.

## Do's and Don'ts

- Do keep amber for the one primary action and the selected state.
- Do keep left = amber, right = cyan everywhere a body is drawn.
- Do say what happens to the photo (it goes to the user's own server).
- Don't use the signage face for buttons, labels or body text.
- Don't show failures in modals; they appear in place in the bottom panel.
- Don't put chrome over the viewfinder.
- Don't claim on-device processing or show reference photos (there are none).
