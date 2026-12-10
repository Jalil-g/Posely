import Svg, { Circle, G, Line } from 'react-native-svg';
import { BONES, HEAD_RATIO } from '../poses';
import { colors } from '../theme';

const SIDE_COLOR = { left: colors.limbLeft, right: colors.limbRight, torso: colors.torso };

/**
 * Draws a pose as a stick figure. `points` are view coordinates (from
 * poseToView or poseToBox) with null for missing landmarks.
 *
 * variant="suggestion": the person's left limbs amber, right cyan, torso
 *   white, each over a dark under-stroke so it reads on any camera scene.
 * variant="ghost": a thin dashed white outline (the pose the photo caught).
 */
export default function PoseFigure({ points, width, height, stroke = 6, variant = 'suggestion' }) {
  const ghost = variant === 'ghost';
  const bones = BONES.filter((b) => points[b.from] && points[b.to]);
  const nose = points[0];
  const shoulders = points[1] && points[2];
  const headRadius = shoulders
    ? Math.max(stroke * 1.6, Math.hypot(points[1][0] - points[2][0], points[1][1] - points[2][1]) * HEAD_RATIO)
    : stroke * 2.2;

  const lines = (color, width, dash) =>
    bones.map((b) => (
      <Line
        key={`${b.from}-${b.to}`}
        x1={points[b.from][0]}
        y1={points[b.from][1]}
        x2={points[b.to][0]}
        y2={points[b.to][1]}
        stroke={color ?? SIDE_COLOR[b.side]}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dash}
      />
    ));

  return (
    <Svg width={width} height={height} pointerEvents="none">
      {ghost ? (
        <G>
          {lines(colors.ghost, Math.max(2, stroke * 0.4), [stroke, stroke * 0.8])}
          {nose && (
            <Circle cx={nose[0]} cy={nose[1]} r={headRadius} stroke={colors.ghost}
              strokeWidth={Math.max(2, stroke * 0.4)} strokeDasharray={[stroke, stroke * 0.8]} fill="none" />
          )}
        </G>
      ) : (
        <G>
          {lines(colors.figureOutline, stroke + 4)}
          {nose && <Circle cx={nose[0]} cy={nose[1]} r={headRadius} stroke={colors.figureOutline} strokeWidth={stroke + 4} fill="none" />}
          {lines(null, stroke)}
          {nose && <Circle cx={nose[0]} cy={nose[1]} r={headRadius} stroke={colors.torso} strokeWidth={stroke} fill="none" />}
        </G>
      )}
    </Svg>
  );
}
