// The 13-landmark pose scheme shared with the API (api/posely/landmarks.py).
// A pose is an array of 13 entries, each [x, y] normalised to the photo
// (0..1 from the left and top edges) or null when that landmark is missing.

export const LANDMARKS = [
  'nose',
  'left_shoulder', 'right_shoulder',
  'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist',
  'left_hip', 'right_hip',
  'left_knee', 'right_knee',
  'left_ankle', 'right_ankle',
];

// Same pairs as the API's CONNECTIONS, tagged with the side of the body they
// belong to so the figure can colour the person's left and right differently.
export const BONES = [
  { from: 1, to: 3, side: 'left' }, { from: 3, to: 5, side: 'left' },
  { from: 2, to: 4, side: 'right' }, { from: 4, to: 6, side: 'right' },
  { from: 1, to: 2, side: 'torso' },
  { from: 1, to: 7, side: 'torso' }, { from: 2, to: 8, side: 'torso' },
  { from: 7, to: 8, side: 'torso' },
  { from: 7, to: 9, side: 'left' }, { from: 9, to: 11, side: 'left' },
  { from: 8, to: 10, side: 'right' }, { from: 10, to: 12, side: 'right' },
];

// Three real poses from the library (api/data/pose_arr.npy, ids 289, 393
// and 615), used to illustrate the Home screen. Not invented figures.
export const SAMPLE_POSES = [
  [[0.422, 0.241], [0.51, 0.297], [0.353, 0.329], [0.612, 0.213], [0.306, 0.428], [0.491, 0.199], [0.296, 0.525], [0.474, 0.524], [0.378, 0.522], [0.445, 0.62], [0.353, 0.628], [0.405, 0.805], [0.343, 0.816]],
  [[0.469, 0.481], [0.563, 0.514], [0.437, 0.538], [0.661, 0.533], [0.364, 0.59], [0.761, 0.522], [0.277, 0.589], [0.585, 0.666], [0.487, 0.678], [0.697, 0.736], [0.412, 0.774], [0.694, 0.877], [0.41, 0.873]],
  [[0.491, 0.223], [0.478, 0.265], [0.376, 0.234], [0.506, 0.347], [0.353, 0.332], [0.499, 0.389], [0.449, 0.384], [0.443, 0.423], [0.39, 0.419], [0.482, 0.547], [0.527, 0.473], [0.494, 0.679], [0.404, 0.538]],
];

/**
 * Map a photo-normalised pose onto a view that shows the photo with
 * "cover" scaling (as the camera preview does), optionally mirrored for the
 * front camera. Returns [x, y] in view pixels or null per landmark.
 */
export function poseToView(pose, { photoWidth, photoHeight, viewWidth, viewHeight, mirror = false }) {
  const scale = Math.max(viewWidth / photoWidth, viewHeight / photoHeight);
  const offsetX = (viewWidth - photoWidth * scale) / 2;
  const offsetY = (viewHeight - photoHeight * scale) / 2;
  return pose.map((point) => {
    if (!point) return null;
    const x = mirror ? 1 - point[0] : point[0];
    return [x * photoWidth * scale + offsetX, point[1] * photoHeight * scale + offsetY];
  });
}

// Head circle radius as a fraction of shoulder width (see PoseFigure).
export const HEAD_RATIO = 0.32;

/**
 * Fit a pose into a box (for thumbnails): centre it and scale it so its
 * bounding box fills `fill` of the box, keeping proportions.
 */
export function poseToBox(pose, { width, height, fill = 0.8, aspect = 0.75 }) {
  // Normalised coordinates are relative to the photo's width and height; the
  // library photos were mostly portrait, so x is stretched by `aspect`.
  const points = pose.filter(Boolean).map(([x, y]) => [x * aspect, y]);
  if (points.length === 0) return pose.map(() => null);
  // Include the head circle in the bounds so it never touches the frame.
  if (pose[0] && pose[1] && pose[2]) {
    const r = Math.hypot((pose[1][0] - pose[2][0]) * aspect, pose[1][1] - pose[2][1]) * HEAD_RATIO;
    const [nx, ny] = [pose[0][0] * aspect, pose[0][1]];
    points.push([nx - r, ny - r], [nx + r, ny + r]);
  }
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1e-3;
  const spanY = Math.max(...ys) - minY || 1e-3;
  const scale = Math.min((width * fill) / spanX, (height * fill) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  return pose.map((p) => (p ? [(p[0] * aspect - minX) * scale + offX, (p[1] - minY) * scale + offY] : null));
}

/** Count landmarks present in a pose. */
export function presentCount(pose) {
  return pose ? pose.filter(Boolean).length : 0;
}
