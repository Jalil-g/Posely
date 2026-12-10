// Design tokens. Every colour, size and spacing value used by a screen comes
// from here; screens never contain raw hex values.
import { useColorScheme } from 'react-native';

const palette = {
  violet950: '#1A0638',
  violet900: '#2A0B5C',
  violet800: '#3B1185',
  violet700: '#4E19AD',
  violet200: '#D9CCFF',
  violet100: '#EEE8FF',
  amber400: '#FFB21A',
  amber300: '#FFC94D',
  amber950: '#2B1A00',
  cyan300: '#4FE3F0',
  white: '#FFFFFF',
  ink: '#0B0B10',
  ink700: '#24242E',
  ink80: 'rgba(11, 11, 16, 0.8)',
  ink60: 'rgba(11, 11, 16, 0.6)',
  coral300: '#FF8A7A',
  coral900: '#4A0F08',
};

// The booth: violet curtain outside, ink-black chrome around the viewfinder.
const light = {
  booth: palette.violet800,
  boothRaised: palette.violet700,
  onBooth: palette.white,
  onBoothMuted: palette.violet100,
  plate: palette.violet100,
  onPlate: palette.violet950,
  onPlateMuted: palette.violet800,
};

const dark = {
  booth: palette.violet950,
  boothRaised: palette.violet900,
  onBooth: palette.white,
  onBoothMuted: palette.violet200,
  plate: palette.violet900,
  onPlate: palette.white,
  onPlateMuted: palette.violet200,
};

// Shared roles that do not change with appearance. The camera screen is
// always dark, like every camera app, because the preview is the content.
const shared = {
  accent: palette.amber400,
  accentPressed: palette.amber300,
  onAccent: palette.amber950,
  chrome: palette.ink,
  chromeRaised: palette.ink700,
  chromeScrim: palette.ink60,
  chromeSolid: palette.ink80,
  onChrome: palette.white,
  onChromeMuted: 'rgba(255, 255, 255, 0.72)',
  frame: palette.white,
  danger: palette.coral300,
  dangerSurface: palette.coral900,
  // Pose figure: the person's own left in amber, right in cyan, torso white.
  limbLeft: palette.amber400,
  limbRight: palette.cyan300,
  torso: palette.white,
  figureOutline: 'rgba(0, 0, 0, 0.55)',
};

export function useTheme() {
  const scheme = useColorScheme();
  return { ...shared, ...(scheme === 'dark' ? dark : light), scheme: scheme ?? 'light' };
}

export const colors = shared;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };

export const radius = { sm: 6, md: 12, pill: 999 };

// Minimum touch target: 48 covers Android's 48dp and iOS's 44pt.
export const touch = 48;

export const fonts = {
  // Condensed signage caps, used only for the name, step numerals and countdown.
  sign: 'BigShoulders_800ExtraBold',
};

// Type roles. Sizes are starting points; React Native scales them with the
// system text size. Display roles cap scaling so they never overflow.
export const type = {
  display: { fontFamily: fonts.sign, fontSize: 64, lineHeight: 64, letterSpacing: 1, maxFontSizeMultiplier: 1.2 },
  countdown: { fontFamily: fonts.sign, fontSize: 180, lineHeight: 190, maxFontSizeMultiplier: 1 },
  stepNumber: { fontFamily: fonts.sign, fontSize: 28, lineHeight: 30, maxFontSizeMultiplier: 1.3 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24 },
  callout: { fontSize: 15, lineHeight: 20 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0.3 },
  button: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
};

export const motion = { fast: 150, base: 220 };
