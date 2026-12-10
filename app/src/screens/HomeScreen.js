import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_URL, apiHost, checkServer } from '../api';
import BoothStrip from '../components/BoothStrip';
import { AppText, PrimaryButton } from '../components/ui';
import { SAMPLE_POSES } from '../poses';
import { space, useTheme } from '../theme';

const MAX_CONTENT_WIDTH = 560;
// From this width (tablets, large landscape windows) the action sits under the
// content instead of being pinned to the bottom edge for thumb reach.
const WIDE = 700;

const STEPS = [
  {
    title: 'Stand back',
    body: 'Get your whole body in the frame. Propping the phone up? Use the timer.',
  },
  {
    title: 'Take a photo',
    body: 'Posely finds your pose and picks three similar poses from its library of 895.',
  },
  {
    title: 'Match the outline',
    body: 'Line your arms and legs up with the figure, then shoot again.',
  },
];

function useServerStatus() {
  const [status, setStatus] = useState(API_URL ? { state: 'checking' } : { state: 'unset' });

  useFocusEffect(
    useCallback(() => {
      if (!API_URL) return undefined;
      let alive = true;
      setStatus({ state: 'checking' });
      checkServer()
        .then((body) => alive && setStatus({ state: 'ready', poses: body.poses_in_library }))
        .catch(() => alive && setStatus({ state: 'down' }));
      return () => {
        alive = false;
      };
    }, []),
  );
  return status;
}

function ServerStatus({ status, theme }) {
  const copy = {
    unset: {
      icon: 'alert-circle',
      text: 'No server set. Add EXPO_PUBLIC_API_URL to app/.env and restart Expo.',
    },
    checking: { icon: 'ellipsis-horizontal-circle', text: `Checking the server at ${apiHost()}…` },
    ready: { icon: 'checkmark-circle', text: `Connected to ${apiHost()}` },
    down: {
      icon: 'close-circle',
      text: `Can't reach ${apiHost()}. Is the server running, and is this phone on the same Wi-Fi?`,
    },
  }[status.state];
  const tint = status.state === 'ready' ? theme.onBooth : status.state === 'checking' ? theme.onBoothMuted : theme.danger;

  return (
    <View style={styles.status} accessible accessibilityRole="text" accessibilityLiveRegion="polite">
      <Ionicons name={copy.icon} size={18} color={tint} style={styles.statusIcon} />
      <AppText role="callout" style={[styles.statusText, { color: theme.onBoothMuted }]}>
        {copy.text}
      </AppText>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const status = useServerStatus();
  // Whether more content sits below the pinned footer (shows a scroll edge).
  const [moreBelow, setMoreBelow] = useState(false);
  const scrollState = useRef({ viewport: 0, content: 0, offset: 0 });
  const updateEdge = (patch) => {
    const st = Object.assign(scrollState.current, patch);
    setMoreBelow(st.viewport > 0 && st.content - st.viewport - st.offset > 4);
  };

  const wide = width >= WIDE;
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - space.xl * 2;
  const bandGap = 6;
  const frameWidth = Math.floor((contentWidth - bandGap * 4) / 3);
  // Short screens get squarer frames so the steps stay in view.
  const short = height < 700;
  const frameHeight = Math.round(frameWidth * (short ? 0.85 : 1.33));

  const actions = (
    <View style={{ width: contentWidth, gap: space.md }}>
      <PrimaryButton
        label="Start posing"
        icon="camera"
        color={theme.accent}
        pressedColor={theme.accentPressed}
        textColor={theme.onAccent}
        onPress={() => navigation.navigate('Camera')}
        accessibilityHint="Opens the camera"
      />
      <ServerStatus status={status} theme={theme} />
      <AppText role="callout" style={{ color: theme.onBoothMuted }}>
        Photos go only to the Posely server you run on your computer, and are not saved.
      </AppText>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.booth }]}>
      <StatusBar style="light" />
      <ScrollView
        scrollEventThrottle={32}
        onScroll={(e) => updateEdge({ offset: e.nativeEvent.contentOffset.y })}
        onLayout={(e) => updateEdge({ viewport: e.nativeEvent.layout.height })}
        onContentSizeChange={(_, h) => updateEdge({ content: h })}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + space.xl, paddingBottom: (wide ? insets.bottom : 0) + space.xl },
          wide && styles.scrollWide,
        ]}
      >
        <View style={[styles.column, { width: contentWidth }]}>
          <AppText role="display" accessibilityRole="header" style={[styles.name, short && styles.nameShort, { color: theme.onBooth }]}>
            Posely
          </AppText>
          <AppText role="body" style={[styles.lede, { color: theme.onBoothMuted }]}>
            Take a photo and Posely draws a pose on top of the camera, sized to your body.
          </AppText>

          <View
            style={styles.strip}
            accessible
            accessibilityLabel="Three example poses from the Posely library, drawn as stick figures"
          >
            <BoothStrip
              poses={SAMPLE_POSES}
              frameWidth={frameWidth}
              frameHeight={frameHeight}
              gap={bandGap}
              background={theme.boothRaised}
            />
          </View>

          <View style={[styles.plate, { backgroundColor: theme.plate }]}>
            {STEPS.map((step, i) => (
              <View key={step.title} style={styles.step}>
                <AppText role="stepNumber" style={[styles.stepNumber, { color: theme.onPlateMuted }]}>
                  {i + 1}
                </AppText>
                <View style={styles.stepText}>
                  <AppText role="headline" style={{ color: theme.onPlate }}>{step.title}</AppText>
                  <AppText role="callout" style={{ color: theme.onPlateMuted }}>{step.body}</AppText>
                </View>
              </View>
            ))}
          </View>

          {wide && <View style={styles.inlineActions}>{actions}</View>}
        </View>
      </ScrollView>

      {!wide && (
        <View
          style={[
            styles.footer,
            { paddingBottom: insets.bottom + space.lg, backgroundColor: theme.booth },
            moreBelow && { borderTopColor: theme.onBoothMuted, borderTopWidth: StyleSheet.hairlineWidth * 2 },
          ]}
        >
          {actions}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { alignItems: 'center' },
  scrollWide: { flexGrow: 1, justifyContent: 'center' },
  inlineActions: { marginTop: space.lg },
  column: { gap: space.lg },
  lede: { maxWidth: 420 },
  strip: { marginTop: space.sm, marginBottom: space.sm, alignItems: 'center' },
  plate: { padding: space.lg, gap: space.lg },
  step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  stepNumber: { width: 22, textAlign: 'center' },
  stepText: { flex: 1, gap: 2 },
  name: { textTransform: 'uppercase' },
  nameShort: { fontSize: 48, lineHeight: 50 },
  footer: { alignItems: 'center', paddingTop: space.md },
  status: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  statusIcon: { marginTop: 1 },
  statusText: { flex: 1 },
});
