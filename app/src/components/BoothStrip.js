import { Pressable, StyleSheet, View } from 'react-native';
import { poseToBox } from '../poses';
import { colors, space } from '../theme';
import PoseFigure from './PoseFigure';
import { AppText } from './ui';

/**
 * A photo-booth strip: a row of frames, each holding one pose.
 * When `onSelect` is given the frames are buttons and `selected` is marked.
 */
export default function BoothStrip({ poses, frameWidth, frameHeight, selected, onSelect, background, labelPrefix = 'Pose' }) {
  return (
    <View style={styles.strip} accessibilityRole={onSelect ? 'tablist' : undefined}>
      {poses.map((pose, i) => {
        const isSelected = selected === i;
        const points = poseToBox(pose, { width: frameWidth, height: frameHeight, fill: 0.78 });
        const frame = (
          <View
            style={[
              styles.frame,
              { width: frameWidth, height: frameHeight, backgroundColor: background },
              onSelect && !isSelected && styles.dimmed,
            ]}
          >
            <PoseFigure points={points} width={frameWidth} height={frameHeight} stroke={Math.max(3, frameWidth / 26)} />
            {onSelect && (
              <AppText role="label" style={styles.number} maxFontSizeMultiplier={1.2}>
                {i + 1}
              </AppText>
            )}
          </View>
        );
        if (!onSelect) return <View key={i}>{frame}</View>;
        return (
          <Pressable
            key={i}
            onPress={() => onSelect(i)}
            accessibilityRole="tab"
            accessibilityLabel={`${labelPrefix} ${i + 1} of ${poses.length}`}
            accessibilityState={{ selected: isSelected }}
            style={[styles.hit, isSelected && styles.selectedRing]}
          >
            {frame}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: space.sm, justifyContent: 'center' },
  frame: {
    borderWidth: 3,
    borderColor: colors.frame,
    overflow: 'hidden',
  },
  dimmed: { opacity: 0.55 },
  hit: { padding: 3, borderWidth: 2, borderColor: 'transparent' },
  selectedRing: { borderColor: colors.accent },
  number: { position: 'absolute', left: 6, top: 4, color: colors.frame },
});
