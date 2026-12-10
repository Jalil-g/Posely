import { Platform } from 'react-native';

// Client for the Posely API (api/app.py in this repository).
//
// The base URL comes from EXPO_PUBLIC_API_URL, for example
// http://192.168.1.20:5002. Expo inlines EXPO_PUBLIC_* variables when the
// bundle is built, so restart `npx expo start` after changing app/.env.

const RAW_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

export const API_URL = RAW_URL.trim().replace(/\/+$/, '');

export const PHOTO_TIMEOUT_MS = 20000;
const HEALTH_TIMEOUT_MS = 4000;

// Every failure the app distinguishes. Screens map these to copy.
export const ErrorKind = {
  notConfigured: 'not_configured',
  network: 'network',
  timeout: 'timeout',
  noPerson: 'no_person',
  poseIncomplete: 'pose_incomplete',
  tooLarge: 'too_large',
  badImage: 'invalid_image',
  server: 'server',
};

export class PoselyError extends Error {
  constructor(kind, message) {
    super(message ?? kind);
    this.kind = kind;
  }
}

/** A readable host for status lines, e.g. "192.168.1.20:5002". */
export function apiHost() {
  return API_URL.replace(/^https?:\/\//, '');
}

async function request(path, options, timeoutMs) {
  if (!API_URL) throw new PoselyError(ErrorKind.notConfigured);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new PoselyError(ErrorKind.timeout);
    throw new PoselyError(ErrorKind.network, error?.message);
  } finally {
    clearTimeout(timer);
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    // Non-JSON body: something other than the Posely API answered.
  }
  if (!response.ok) {
    const code = body?.error?.code;
    const known =
      code === 'missing_image' ? ErrorKind.badImage
      : Object.values(ErrorKind).includes(code) ? code
      : ErrorKind.server;
    throw new PoselyError(known, body?.error?.message);
  }
  if (!body) throw new PoselyError(ErrorKind.server, 'The server did not answer with JSON.');
  return body;
}

/** GET / : resolves to { status, poses_in_library } when the server is up. */
export function checkServer() {
  return request('/', { method: 'GET' }, HEALTH_TIMEOUT_MS);
}

/**
 * POST /api/photo with a local photo URI from the camera.
 * Resolves to { landmarks, connections, image_size, user_pose, suggestions }.
 */
export async function suggestPoses(photoUri) {
  const form = new FormData();
  if (Platform.OS === 'web') {
    // Browsers need a real Blob; React Native accepts a { uri } descriptor.
    const blob = await (await fetch(photoUri)).blob();
    form.append('image', blob, 'photo.jpg');
  } else {
    form.append('image', { uri: photoUri, name: 'photo.jpg', type: 'image/jpeg' });
  }
  return request('/api/photo', { method: 'POST', body: form }, PHOTO_TIMEOUT_MS);
}
