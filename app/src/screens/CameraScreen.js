import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiHost, ErrorKind, PHOTO_TIMEOUT_MS, PoselyError, suggestPoses } from '../api';
import BoothStrip from '../components/BoothStrip';
import PoseFigure from '../components/PoseFigure';
import { AppText, IconButton, PrimaryButton, TextButton } from '../components/ui';
import { poseToView } from '../poses';
import { colors, motion, radius, space, touch } from '../theme';

const TIMER_STEPS = [0, 3, 10];

function errorCopy(kind) {
  switch (kind) {
    case ErrorKind.notConfigured:
      return {
        title: 'No server set',
        body: 'Add EXPO_PUBLIC_API_URL to app/.env, then restart Expo. The README shows how.',
      };
    case ErrorKind.network:
      return {
        title: "Can't reach the server",
        body: `Check that the Posely server is running at ${apiHost()} and that this phone is on the same Wi-Fi.`,
      };
    case ErrorKind.timeout:
      return {
        title: 'The server took too long',
        body: `No answer in ${PHOTO_TIMEOUT_MS / 1000} seconds. Check the server window for errors, then try again.`,
      };
    case ErrorKind.noPerson:
      return {
        title: 'Nobody found in the photo',
        body: 'Step back so your whole body is in the frame, then take the photo again.',
      };
    case ErrorKind.poseIncomplete:
      return {
        title: 'Too little of you is visible',
        body: 'Your shoulders, arms and hips need to be in the frame. Step back and try again.',
      };
    case ErrorKind.tooLarge:
      return { title: 'Photo too large', body: 'The server accepts photos up to 10 MB. Try again.' };
    case ErrorKind.badImage:
      return { title: "The photo couldn't be read", body: 'Take the photo again.' };
    case 'camera':
      return { title: "The camera didn't start", body: 'Close this screen and open it again.' };
    default:
      return {
        title: 'Something went wrong on the server',
        body: 'Check the server window for an error message, then try again.',
      };
  }
}

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

function PermissionScreen({ permission, requestPermission, onClose, insets }) {
  const canAsk = permission.canAskAgain;
  return (
    <View style={[styles.permission, { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]}>
      <StatusBar style="light" />
      <View style={styles.permissionBody}>
        <Ionicons name="camera-outline" size={48} color={colors.onChrome} />
        <AppText role="title" accessibilityRole="header" style={styles.onChrome}>
          Posely needs the camera
        </AppText>
        <AppText role="body" style={styles.onChromeMuted}>
          It draws the suggested pose over the live camera. A photo is sent to your own Posely
          server only when you press the shutter.
        </AppText>
        {!canAsk && (
          <AppText role="callout" style={styles.onChromeMuted}>
            Camera access is turned off for Posely. Turn it on in Settings.
          </AppText>
        )}
      </View>
      <View style={styles.permissionActions}>
        <PrimaryButton
          label={canAsk ? 'Allow camera' : 'Open Settings'}
          color={colors.accent}
          pressedColor={colors.accentPressed}
          textColor={colors.onAccent}
          onPress={canAsk ? requestPermission : () => Linking.openSettings()}
        />
        <View style={styles.center}>
          <TextButton label="Not now" color={colors.onChrome} onPress={onClose} />
        </View>
      </View>
    </View>
  );
}

export default function CameraScreen({ navigation }) {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();

  const [facing, setFacing] = useState('back');
  const [timer, setTimer] = useState(0);
  const [phase, setPhase] = useState('aim'); // aim | countdown | thinking | match
  const [count, setCount] = useState(0);
  const [result, setResult] = useState(null); // { response, mirror }
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [preview, setPreview] = useState({ width: 0, height: 0 });

  const flash = useRef(new Animated.Value(0)).current;
  const busy = phase === 'countdown' || phase === 'thinking';

  const close = useCallback(() => navigation.goBack(), [navigation]);

  const capture = useCallback(async () => {
    if (!cameraRef.current) return;
    setPhase('thinking');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!reduceMotion) {
      flash.setValue(0.85);
      Animated.timing(flash, { toValue: 0, duration: motion.base * 2, useNativeDriver: true }).start();
    }
    const mirror = facing === 'front';
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6 });
      const response = await suggestPoses(photo.uri);
      setResult({ response, mirror });
      setSelected(0);
      setPhase('match');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      AccessibilityInfo.announceForAccessibility(
        `Found ${response.suggestions.length} poses. Showing pose 1. Match the outline.`,
      );
    } catch (e) {
      const kind = e instanceof PoselyError ? e.kind : ErrorKind.server;
      setError(kind);
      setPhase(result ? 'match' : 'aim');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      AccessibilityInfo.announceForAccessibility(errorCopy(kind).title);
    }
  }, [facing, flash, reduceMotion, result]);

  // Self-timer: count down, then capture.
  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    if (count === 0) {
      capture();
      return undefined;
    }
    AccessibilityInfo.announceForAccessibility(String(count));
    Haptics.selectionAsync().catch(() => {});
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, count, capture]);

  const onShutter = () => {
    if (busy) return;
    setError(null);
    if (timer > 0) {
      setCount(timer);
      setPhase('countdown');
    } else {
      capture();
    }
  };

  const cancelCountdown = () => {
    setPhase(result ? 'match' : 'aim');
    setCount(0);
  };

  const clearSuggestions = () => {
    setResult(null);
    setError(null);
    setPhase('aim');
  };

  if (!permission) {
    return (
      <View style={[styles.root, styles.center]}>
        <StatusBar style="light" />
        <ActivityIndicator color={colors.onChrome} accessibilityLabel="Checking camera access" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <PermissionScreen permission={permission} requestPermission={requestPermission} onClose={close} insets={insets} />
    );
  }

  const suggestions = result?.response.suggestions ?? [];
  const current = suggestions[selected];
  const imageSize = result?.response.image_size;
  const mapping = imageSize && preview.width > 0 && {
    photoWidth: imageSize.width,
    photoHeight: imageSize.height,
    viewWidth: preview.width,
    viewHeight: preview.height,
    mirror: result.mirror,
  };
  const strokeWidth = Math.max(5, Math.round(preview.width / 60));
  // Strip frames grow on tablets but stay compact on phones.
  const frameWidth = Math.round(Math.min(96, Math.max(56, preview.width / 7)));

  const hint = (() => {
    if (phase === 'countdown') return 'Get into position';
    if (phase === 'thinking') return 'Finding poses…';
    if (phase === 'match') return 'Match the outline';
    return 'Fit your whole body in';
  })();

  const message = error ? errorCopy(error) : null;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => setPreview(e.nativeEvent.layout)}
      >
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          mode="picture"
          onCameraReady={() => setCameraReady(true)}
          onMountError={() => setError('camera')}
          accessibilityLabel="Camera preview"
        />
        {mapping && current && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <PoseFigure
              variant="ghost"
              points={poseToView(result.response.user_pose, mapping)}
              width={preview.width}
              height={preview.height}
              stroke={strokeWidth}
            />
          </View>
        )}
        {mapping && current && (
          <View
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            accessible
            accessibilityLabel={`Suggested pose ${selected + 1} of ${suggestions.length}, drawn over the camera`}
          >
            <PoseFigure
              points={poseToView(current.aligned_pose, mapping)}
              width={preview.width}
              height={preview.height}
              stroke={strokeWidth}
            />
          </View>
        )}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: flash }]} />
        {phase === 'countdown' && count > 0 && (
          <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="box-none">
            <AppText role="countdown" style={styles.countdown} accessibilityLiveRegion="assertive">
              {count}
            </AppText>
          </View>
        )}
      </View>

      {/* Top chrome */}
      <View style={[styles.topBar, { paddingTop: insets.top + space.sm }]}>
        <IconButton icon="close" label="Close camera" color={colors.onChrome} background={colors.chromeScrim} onPress={close} />
        <View style={styles.hint} accessibilityLiveRegion="polite">
          <AppText role="label" style={styles.onChrome} numberOfLines={2} maxFontSizeMultiplier={1.5}>
            {hint}
          </AppText>
        </View>
        <View style={styles.topRight}>
          <IconButton
            icon="timer-outline"
            label={timer ? `Self-timer ${timer} seconds` : 'Self-timer off'}
            accessibilityHint="Changes the self-timer"
            color={timer ? colors.accent : colors.onChrome}
            background={colors.chromeScrim}
            size={22}
            onPress={() => setTimer((t) => TIMER_STEPS[(TIMER_STEPS.indexOf(t) + 1) % TIMER_STEPS.length])}
          >
            {timer > 0 && (
              <AppText role="label" style={{ color: colors.accent }} maxFontSizeMultiplier={1.2}>
                {timer}s
              </AppText>
            )}
          </IconButton>
          <IconButton
            icon="camera-reverse-outline"
            label={facing === 'back' ? 'Switch to front camera' : 'Switch to back camera'}
            color={colors.onChrome}
            background={colors.chromeScrim}
            onPress={() => {
              setFacing((f) => (f === 'back' ? 'front' : 'back'));
              setCameraReady(false);
              clearSuggestions();
            }}
          />
        </View>
      </View>

      {/* Bottom chrome */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + space.lg }]}>
        {message && (
          <View style={styles.error} accessible accessibilityRole="alert">
            <Ionicons name="alert-circle" size={22} color={colors.danger} />
            <View style={styles.errorText}>
              <AppText role="headline" style={styles.onChrome}>{message.title}</AppText>
              <AppText role="callout" style={styles.onChromeMuted}>{message.body}</AppText>
            </View>
            <IconButton icon="close" label="Dismiss message" color={colors.onChrome} size={20} onPress={() => setError(null)} />
          </View>
        )}

        {phase === 'match' && suggestions.length > 0 && (
          <View style={styles.stripArea}>
            <BoothStrip
              poses={suggestions.map((s) => s.pose)}
              frameWidth={frameWidth}
              frameHeight={Math.round(frameWidth * 1.33)}
              selected={selected}
              onSelect={(i) => {
                setSelected(i);
                Haptics.selectionAsync().catch(() => {});
              }}
              background={colors.chromeSolid}
            />
            <View style={styles.legend} accessible accessibilityLabel="Amber lines are your left side. Cyan lines are your right side.">
              <View style={[styles.swatch, { backgroundColor: colors.limbLeft }]} />
              <AppText role="label" style={styles.onChromeMuted}>Your left</AppText>
              <View style={[styles.swatch, { backgroundColor: colors.limbRight }]} />
              <AppText role="label" style={styles.onChromeMuted}>Your right</AppText>
            </View>
          </View>
        )}

        <View style={styles.controls}>
          <View style={styles.side}>
            {phase === 'match' && (
              <TextButton label="Clear" color={colors.onChrome} onPress={clearSuggestions} accessibilityHint="Removes the suggested pose" />
            )}
            {phase === 'countdown' && <TextButton label="Cancel" color={colors.onChrome} onPress={cancelCountdown} />}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={phase === 'match' ? 'Take another photo' : 'Take photo'}
            accessibilityHint={timer ? `Starts a ${timer} second timer, then finds poses` : 'Finds poses that fit you'}
            accessibilityState={{ disabled: busy || !cameraReady, busy: phase === 'thinking' }}
            disabled={busy || !cameraReady}
            onPress={onShutter}
            style={({ pressed }) => [styles.shutter, { opacity: !cameraReady ? 0.5 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
          >
            <View style={styles.shutterInner}>
              {phase === 'thinking' && <ActivityIndicator color={colors.chrome} />}
            </View>
          </Pressable>
          <View style={styles.side} />
        </View>
      </View>
    </View>
  );
}

const SHUTTER = 76;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.chrome },
  center: { alignItems: 'center', justifyContent: 'center' },
  onChrome: { color: colors.onChrome },
  onChromeMuted: { color: colors.onChromeMuted },
  flash: { backgroundColor: colors.frame },
  countdown: { color: colors.frame, textShadowColor: colors.figureOutline, textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  topRight: { flexDirection: 'row', gap: space.sm },
  hint: {
    flex: 1,
    minHeight: touch,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.chromeScrim,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: space.md,
    paddingHorizontal: space.lg,
    gap: space.md,
    backgroundColor: colors.chromeScrim,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSurface,
  },
  errorText: { flex: 1, gap: 2 },
  stripArea: { alignItems: 'center', gap: space.sm },
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  swatch: { width: 14, height: 4, borderRadius: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { flex: 1, alignItems: 'flex-start' },
  shutter: {
    width: SHUTTER,
    height: SHUTTER,
    borderRadius: SHUTTER / 2,
    borderWidth: 4,
    borderColor: colors.frame,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: SHUTTER - 16,
    height: SHUTTER - 16,
    borderRadius: (SHUTTER - 16) / 2,
    backgroundColor: colors.frame,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permission: { flex: 1, backgroundColor: colors.chrome, paddingHorizontal: space.xl, justifyContent: 'space-between' },
  permissionBody: { gap: space.lg, marginTop: space.xxxl },
  permissionActions: { gap: space.sm, alignItems: 'stretch' },
});
