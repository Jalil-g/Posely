import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, space, touch, type } from '../theme';

/** Text in one of the theme's type roles. */
export function AppText({ role = 'body', style, children, ...rest }) {
  const { maxFontSizeMultiplier, ...roleStyle } = type[role];
  return (
    <Text maxFontSizeMultiplier={maxFontSizeMultiplier} style={[roleStyle, style]} {...rest}>
      {children}
    </Text>
  );
}

/** Full-width filled button for the one primary action on a screen. */
export function PrimaryButton({ label, onPress, color, textColor, pressedColor, icon, disabled, accessibilityHint }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: pressed ? pressedColor ?? color : color, opacity: disabled ? 0.5 : 1 },
      ]}
    >
      {icon && <Ionicons name={icon} size={22} color={textColor} />}
      <AppText role="button" style={{ color: textColor }}>{label}</AppText>
    </Pressable>
  );
}

/** Text-only button for secondary actions. */
export function TextButton({ label, onPress, color, accessibilityHint }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textButton, { opacity: pressed ? 0.6 : 1 }]}
    >
      <AppText role="headline" style={{ color }}>{label}</AppText>
    </Pressable>
  );
}

/** Round icon button for camera chrome. Always labelled for screen readers. */
export function IconButton({ icon, label, onPress, color, background, size = 24, selected, accessibilityHint, children }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.icon, { backgroundColor: background, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={styles.iconInner}>
        {icon && <Ionicons name={icon} size={size} color={color} />}
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 56,
    borderRadius: radius.md,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  textButton: { minHeight: touch, justifyContent: 'center', paddingHorizontal: space.sm },
  icon: {
    minWidth: touch,
    height: touch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  iconInner: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
