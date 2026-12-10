# Unsplash scraper (archived)

This script built the original hackathon dataset: it searched Unsplash and
downloaded the matching photos into an `unsplash/` folder. Those photos were
then run through MediaPipe to produce the pose library in `api/data/`.

- It calls Unsplash's internal `napi` search endpoint, which is not a
  supported public API and may stop working or break Unsplash's terms at any
  time. For new work use the official API (<https://unsplash.com/developers>)
  with your own access key.
- The downloaded photos are not part of this repository and are not
  redistributed; only the extracted landmarks and file names are.
- A hard-coded anonymous tracking cookie was removed in December 2026.

Nothing in the app or API depends on this folder.
