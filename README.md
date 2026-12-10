# Posely

<img src="logo.png" alt="Posely logo" width="160" height="160">

Posely is a phone app that suggests a pose for your photo. You take a picture
of yourself (or a friend does), a small Python server finds your body pose with
[MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker),
picks the three closest poses from a library of 895 reference poses, and the
app draws the suggestion as a stick figure over the live camera, sized and
placed on your body, so you can line yourself up and shoot again.

It started as a weekend hackathon project in January 2024 and was revived in
December 2026. See [History](#history) for what changed.

| Home | Suggestion over the camera | Nobody in the photo |
| --- | --- | --- |
| <img src="docs/screenshots/home.jpg" width="240" alt="Home screen: the Posely name, three example poses in photo-booth frames, three numbered steps and a Start posing button"> | <img src="docs/screenshots/suggestion.jpg" width="240" alt="Camera screen: a suggested pose drawn as a stick figure over a person, with three suggestions set in a white photo-booth strip below the camera view and a shutter button"> | <img src="docs/screenshots/no-person.jpg" width="240" alt="Camera screen showing the message Nobody found in the photo"> |

The screenshots are the app's own code rendered with react-native-web in a
browser, with a CC0 photo as the camera feed
([source](api/tests/fixtures/README.md)). The app has not been run on a phone or
simulator since the revival.

## How it works

```
phone app (Expo)                         your computer (Flask)
---------------------------------        ----------------------------------------
take photo  ---- POST /api/photo ---->   decode image, run MediaPipe Pose
                                         keep 13 landmarks
                                         compare with 895 library poses
draw suggestion over  <---- JSON -----   return your pose + 3 nearest poses,
the live preview                         each also aligned onto your body
```

**Landmarks.** Posely uses 13 of MediaPipe's 33 pose landmarks, always in this
order (left and right are the person's own):

| # | Landmark | # | Landmark |
|---|---|---|---|
| 0 | nose | 7 | left hip |
| 1 | left shoulder | 8 | right hip |
| 2 | right shoulder | 9 | left knee |
| 3 | left elbow | 10 | right knee |
| 4 | right elbow | 11 | left ankle |
| 5 | left wrist | 12 | right ankle |
| 6 | right wrist | | |

The stick figure joins `[1,3] [3,5] [2,4] [4,6] [1,2] [1,7] [2,8] [7,8]
[7,9] [9,11] [8,10] [10,12]`. The app colours the person's left side amber
and right side cyan.

**Matching.** Each library pose is compared on the landmarks both poses have
(at least 6), after centring and scaling both to the same size, so where you
stand in the frame and how far away you are do not matter. Poses that cover
more of your visible landmarks are preferred. The suggestions are the library
poses *closest* to the pose you are already in.

**The pose library** (`api/data/pose_arr.npy`, `api/data/name_arr.json`)
holds landmarks the hackathon team extracted from photos found on Unsplash.
Only the landmarks and the original file names are in this repository; the
photos are not, so the app can only ever show stick figures.

**Privacy.** Photos are uploaded to the server you run, held in memory for
the request, and not written to disk or kept. Nothing is processed on the
phone.

## Requirements

- Python 3.11 or 3.12 (tested on macOS arm64; CI runs Ubuntu). MediaPipe
  0.10.21 has no wheels for Python 3.13 or later.
- Node.js 22.13+ or 24.3+ (Expo SDK 58's requirement; tested with Node 24) and npm.
- A phone with [Expo Go](https://expo.dev/go) for SDK 58, or an iOS
  Simulator / Android emulator. The phone and the computer running the server
  must be on the same Wi-Fi network.

## Run the server

```bash
git clone https://github.com/Jalil-g/Posely.git
cd Posely/api
python3.11 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
POSELY_HOST=0.0.0.0 python app.py  # Windows (PowerShell): $env:POSELY_HOST="0.0.0.0"; python app.py
```

`POSELY_HOST=0.0.0.0` lets your phone reach the server over Wi-Fi. Without it
the server only listens on `127.0.0.1` (fine for a simulator on the same
machine). Other settings:

| Variable | Default | Meaning |
|---|---|---|
| `POSELY_HOST` | `127.0.0.1` | Interface to listen on |
| `POSELY_PORT` | `5002` | Port |
| `FLASK_DEBUG` | unset | `1` turns on Flask's debugger. Never on a network others can reach: it allows running code on your machine. |

Check it: `curl http://localhost:5002/` should print
`{"poses_in_library":895,"status":"ok"}`.

Find your computer's address on the local network (macOS:
`ipconfig getifaddr en0`; Linux: `hostname -I`; Windows: `ipconfig`).

## Run the app

```bash
cd Posely/app
cp .env.example .env               # then edit EXPO_PUBLIC_API_URL
npm install
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `app/.env` to the server's address as seen from
the phone, for example `http://192.168.1.20:5002`. Expo reads it when it
starts, so restart `npx expo start` after changing it. Scan the QR code with
Expo Go (Android) or the Camera app (iOS).

The Home screen shows whether the app can reach the server. If it cannot:
the server must be started with `POSELY_HOST=0.0.0.0`, both devices must be on
the same network, and the computer's firewall must allow the port.

## API

### `POST /api/photo`

Multipart form with the photo in field `image` (JPEG, PNG or anything Pillow
reads, up to 10 MB; EXIF rotation is honoured).

```bash
curl -F image=@api/tests/fixtures/person.jpg http://localhost:5002/api/photo
```

`200 OK`:

```json
{
  "landmarks": ["nose", "left_shoulder", "...13 names"],
  "connections": [[1, 3], [3, 5], "..."],
  "image_size": {"width": 427, "height": 640},
  "user_pose": [[0.5127, 0.2608], [0.6136, 0.3561], [0.4335, 0.3522], "...13 points, null where missing"],
  "suggestions": [
    {"id": 769, "score": 0.2007, "pose": ["...13 points"], "aligned_pose": ["...13 points"]},
    {"id": 192, "score": 0.226, "...": "..."},
    {"id": 306, "score": 0.2311, "...": "..."}
  ]
}
```

Points are `[x, y]` normalised to the image (0 to 1 from the left and top
edges) or `null` where the landmark is not visible. `pose` is the library pose
in its own photo's coordinates; `aligned_pose` is the same pose moved and
scaled onto the user's body in the uploaded photo, which is what the app
draws. `image_size` is the size the server analysed (aspect ratio matches the
upload). Lower `score` is closer.

Errors are JSON `{"error": {"code": "...", "message": "..."}}`:

| Status | `code` | When |
|---|---|---|
| 400 | `missing_image` | No `image` field |
| 400 | `invalid_image` | The file is not a readable image |
| 413 | `too_large` | Upload over 10 MB |
| 422 | `no_person` | No person detected |
| 422 | `pose_incomplete` | Fewer than 6 landmarks visible, or no library pose shares 6 |
| 500 | `server_error` | Anything else (details in the server log) |

### `GET /`

Health check: `{"status": "ok", "poses_in_library": 895}`.

## Tests

```bash
cd api
pip install -r requirements-dev.txt
pytest
```

## Project layout

```
api/                 Flask server
  app.py             HTTP endpoints and configuration
  posely/            landmark extraction (landmarks.py) and matching (matching.py)
  data/              the 895-pose library
  tests/             pytest suite and a CC0 fixture photo
app/                 Expo / React Native app
  App.js, index.js   entry and navigation
  src/screens/       Home and Camera screens
  src/components/    pose figure, booth strip, buttons
  src/api.js         API client (reads EXPO_PUBLIC_API_URL)
  src/theme.js       colours, type and spacing tokens
  PRODUCT.md, DESIGN.md   product and design notes for the app
notebooks/           hackathon notebooks; legacy_cnn/ holds the archived CNN
tools/scraper/       the original Unsplash scraper (archived)
tools/make_app_icons.py  renders the app icon and splash from a library pose
docs/screenshots/    images used in this README
```

## History

Posely was built in a weekend at a hackathon on 27-28 January 2024 (the app was
called `mchacks`). The original version:

- trained a small PyTorch CNN to predict the 13 landmarks from a grayscale
  photo, then looked up the nearest library pose;
- sent back three images (your photo with landmarks, the matched reference
  photo, and a transparent skeleton) and overlaid them on the camera.

The trained weights (about 2 GB) and the reference photos were never
committed and no longer exist, so that version cannot be run again. The December
2026 revival replaced the CNN with MediaPipe directly (which the CNN had been
trained to imitate), returns landmarks instead of images, fixes the matching,
upgrades the app to Expo SDK 58 and redesigns it. The CNN code and training
notebook are kept in [`notebooks/legacy_cnn/`](notebooks/legacy_cnn/README.md)
as a record.

The hackathon README also described on-device processing, learning from your
feedback and context-aware recommendations. Those features never existed and
are not claimed here.

Hackathon screenshots:
[1](https://github.com/Jalil-g/Posely/assets/116526066/2d3c8a8f-dede-4b12-b589-a6eda6e06765),
[2](https://github.com/Jalil-g/Posely/assets/116526066/81adb0d3-ee5f-4e3c-acc9-50dfb2575360),
[3](https://github.com/Jalil-g/Posely/assets/116526066/48baf4ec-d950-4d2e-99a8-e44b918ad2a1).

## Credits

Built by [Murad Ismayilov](https://github.com/MYRADhub),
[Jalil Jabbarli](https://github.com/Jalil-g),
[Abrar Mohammad Fuad](https://github.com/abrarfuad27) and
[Varun Shiri](https://github.com/varunks99).

`notebooks/drawing_utils_custom.py` is a modified copy of MediaPipe's
`drawing_utils.py` (Apache License 2.0, copyright The MediaPipe Authors). The
test photo is CC0, credited in `api/tests/fixtures/README.md`. The UI uses the
Big Shoulders typeface (SIL Open Font License).

## License

No license has been chosen yet, so all rights are reserved by the authors.
