import { Pressable, StyleSheet, View } from 'react-native';
import { poseToBox } from '../poses';
import { colors } from '../theme';
import PoseFigure from './PoseFigure';
import { AppText } from './ui';

/**
 * A photo-booth strip: one continuous white band with the frames set into it,
 * square-cornered and flat, like the print a booth hands you.
 * When `onSelect` is given the frames are tabs and `selected` is marked.
 */
export default function BoothStrip({ poses, frameWidth, frameHeight, selected, onSelect, background, gap = 6, labelPrefix = 'Pose' }) {
  const stroke = Math.max(2.5, frameWidth / 24);
  return (
    <View style={[styles.band, { padding: gap, gap }]} accessibilityRole={onSelect ? 'tablist' : undefined}>
      {poses.map((pose, i) => {
        const isSelected = selected === i;
        const points = poseToBox(pose, { width: frameWidth, height: frameHeight, fill: 0.8 });
        const frame = (
          <View
            style={[
              { width: frameWidth, height: frameHeight, backgroundColor: background },
              onSelect && !isSelected && styles.dimmed,
            ]}
          >
            <PoseFigure points={points} width={frameWidth} height={frameHeight} stroke={stroke} />
            {onSelect && (
              <AppText role="label" style={styles.number} maxFontSizeMultiplier={1.2}>
                {i + 1}
              </AppText>
            )}
            {isSelected && <View pointerEvents="none" style={styles.selected} />}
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
            hitSlop={{ top: gap, bottom: gap }}
          >
            {frame}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row', backgroundColor: colors.frame, alignSelf: 'center' },
  dimmed: { opacity: 0.5 },
  selected: { ...StyleSheet.absoluteFillObject, borderWidth: 3, borderColor: colors.accent },
  number: { position: 'absolute', left: 5, top: 3, color: colors.frame },
});
