import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CHALK_TONE_PALETTE, type Scene } from '@loom/shared';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  buildSmoothCurvePath,
  layoutSceneElements,
  type LaidOutElement,
} from '../lib/layoutEngine';

interface ScenePlayerProps {
  scene: Scene;
  currentStepIndex: number;
  highlightedIds?: string[];
  /** Optional SVG element ref for html-to-image self-check capture in Phase 5 */
  svgRef?: React.Ref<SVGSVGElement>;
}

const PLOT_RECT = {
  left: 96,
  top: 78,
  width: BOARD_WIDTH - 160,
  height: BOARD_HEIGHT - 148,
};

function computeVisibility(scene: Scene, currentStepIndex: number) {
  const revealed = new Set<string>();
  const active = new Set<string>();
  const drawnArrows = new Set<string>();
  const pulsing = new Set<string>();

  const clampedIdx = Math.min(currentStepIndex, scene.steps.length - 1);
  for (let i = 0; i <= clampedIdx; i++) {
    const step = scene.steps[i];
    if (!step) continue;
    for (const id of step.targetIds) {
      revealed.add(id);
      if (step.action === 'draw_arrow') drawnArrows.add(id);
      if (i === clampedIdx) {
        active.add(id);
        if (step.action === 'pulse') pulsing.add(id);
      }
    }
  }

  // If a step didn't reference an element yet and we're on the final step, show all so board feels complete
  if (clampedIdx === scene.steps.length - 1) {
    scene.elements.forEach((el) => revealed.add(el.id));
  }
  // Always reveal axes/curves baseline softly once scene starts
  scene.elements.forEach((el) => {
    if (el.kind === 'axis') revealed.add(el.id);
  });

  return { revealed, active, drawnArrows, pulsing };
}

function renderChalkTextLines(
  lines: string[],
  x: number,
  yCenter: number,
  fontSize: number,
  color: string,
  subLines: string[] = [],
  subFontSize = 14,
) {
  const mainH = lines.length * (fontSize + 4);
  const subH = subLines.length * (subFontSize + 3);
  const totalH = mainH + (subLines.length > 0 ? subH + 4 : 0);
  const startY = yCenter - totalH / 2 + fontSize * 0.82;

  return (
    <g>
      {lines.map((line, i) => (
        <text
          key={`l-${i}`}
          x={x}
          y={startY + i * (fontSize + 4)}
          textAnchor="middle"
          fill={color}
          fontFamily="Patrick Hand, sans-serif"
          fontSize={fontSize}
        >
          {line}
        </text>
      ))}
      {subLines.map((line, i) => (
        <text
          key={`s-${i}`}
          x={x}
          y={startY + mainH + 4 + i * (subFontSize + 3)}
          textAnchor="middle"
          fill={color}
          fillOpacity={0.85}
          fontFamily="Nunito, sans-serif"
          fontSize={subFontSize}
          fontWeight={600}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

export function ScenePlayer({
  scene,
  currentStepIndex,
  highlightedIds = [],
  svgRef,
}: ScenePlayerProps) {
  const laidOut = useMemo(() => layoutSceneElements(scene.elements), [scene.elements]);
  const byId = useMemo(() => {
    const map = new Map<string, LaidOutElement>();
    laidOut.forEach((item) => map.set(item.element.id, item));
    return map;
  }, [laidOut]);

  const { revealed, active, pulsing } = useMemo(
    () => computeVisibility(scene, currentStepIndex),
    [scene, currentStepIndex],
  );

  const highlightSet = useMemo(() => new Set(highlightedIds), [highlightedIds]);
  const isTimeline = scene.templateType === 'timeline';
  const nodeItems = laidOut.filter(
    (item) =>
      item.element.kind === 'box' ||
      item.element.kind === 'card' ||
      item.element.kind === 'circle',
  );
  const arrowItems = laidOut.filter((item) => item.element.kind === 'arrow');
  const curveItems = laidOut.filter((item) => item.element.kind === 'curve');
  const axisItems = laidOut.filter((item) => item.element.kind === 'axis');
  const labelItems = laidOut.filter((item) => item.element.kind === 'label' || item.element.kind === 'icon');

  // Auto-generate subtle causal connectors if a cause_effect_chain omitted explicit arrow elements
  const autoArrows =
    scene.templateType === 'cause_effect_chain' && arrowItems.length === 0 && nodeItems.length > 1
      ? nodeItems.slice(0, -1).map((from, i) => ({
          id: `auto_arrow_${i}`,
          from,
          to: nodeItems[i + 1],
        }))
      : [];

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Animated chalk scene: ${scene.title}`}
      data-scene-id={scene.id}
      data-template-type={scene.templateType}
    >
      <defs>
        <marker
          id="chalk-arrow-head"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#F3E3B4" />
        </marker>
      </defs>

      {/* Chalkboard Background + Subtle Border */}
      <rect
        x="0"
        y="0"
        width={BOARD_WIDTH}
        height={BOARD_HEIGHT}
        rx="14"
        fill="#2C4A3E"
      />
      <rect
        x="10"
        y="10"
        width={BOARD_WIDTH - 20}
        height={BOARD_HEIGHT - 20}
        rx="10"
        fill="none"
        stroke="#6E8586"
        strokeWidth="1.5"
        strokeDasharray="6 6"
        opacity="0.45"
      />

      {/* Scene Title Header (chalk write-on feel) */}
      <motion.text
        key={`${scene.id}-title`}
        x={BOARD_WIDTH / 2}
        y="40"
        textAnchor="middle"
        fill="#F3E3B4"
        fontFamily="Patrick Hand, sans-serif"
        fontSize="24"
        initial={{ opacity: 0, y: 34 }}
        animate={{ opacity: 1, y: 40 }}
        transition={{ duration: 0.45 }}
      >
        {scene.title}
      </motion.text>

      {/* Template Tag Chip */}
      <text
        x={BOARD_WIDTH - 26}
        y="36"
        textAnchor="end"
        fill="#D7EDE0"
        opacity="0.7"
        fontFamily="Nunito, sans-serif"
        fontSize="11"
        fontWeight="700"
      >
        {scene.templateType.replace(/_/g, ' ').toUpperCase()}
      </text>

      {/* --- TEMPLATE 1: TIMELINE RAIL --- */}
      {isTimeline && nodeItems.length > 0 && (
        <g>
          <motion.line
            x1="60"
            y1="205"
            x2={BOARD_WIDTH - 60}
            y2="205"
            stroke="#FAF5EA"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
          {nodeItems.map((item, idx) => {
            const show = revealed.has(item.element.id);
            const dotX =
              nodeItems.length === 1
                ? BOARD_WIDTH / 2
                : 110 + (idx / (nodeItems.length - 1)) * (BOARD_WIDTH - 220);
            const palette = CHALK_TONE_PALETTE[item.element.tone];
            const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
            const above = idx % 2 === 0;
            const boxY = above ? 120 : 292;

            return (
              <motion.g
                key={item.element.id}
                data-element-id={item.element.id}
                initial={{ opacity: 0, y: above ? -12 : 12 }}
                animate={{
                  opacity: show ? 1 : 0.14,
                  y: 0,
                  scale: isActive ? 1.04 : 1,
                }}
                transition={{ duration: 0.4 }}
                style={{ transformOrigin: `${dotX}px ${boxY}px` }}
              >
                <line
                  x1={dotX}
                  y1={205}
                  x2={dotX}
                  y2={above ? boxY + item.h / 2 : boxY - item.h / 2}
                  stroke={palette.stroke}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle
                  cx={dotX}
                  cy={205}
                  r={isActive ? 10 : 7.5}
                  fill={isActive ? '#F3E3B4' : palette.stroke}
                  stroke="#2C4A3E"
                  strokeWidth="2.5"
                />
                <rect
                  x={dotX - item.w / 2}
                  y={boxY - item.h / 2}
                  width={item.w}
                  height={item.h}
                  rx="14"
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.2}
                />
                {renderChalkTextLines(
                  item.lines,
                  dotX,
                  boxY,
                  item.fontSize,
                  palette.text,
                  item.subLines,
                  item.subFontSize,
                )}
              </motion.g>
            );
          })}
        </g>
      )}

      {/* --- TEMPLATE 2: CURVE GRAPH AXES & CURVES --- */}
      {(scene.templateType === 'curve_graph' || axisItems.length > 0 || curveItems.length > 0) && (
        <g>
          {/* Subtle grid lines */}
          {[0.25, 0.5, 0.75, 1].map((t) => (
            <line
              key={`gx-${t}`}
              x1={PLOT_RECT.left}
              y1={PLOT_RECT.top + PLOT_RECT.height * (1 - t)}
              x2={PLOT_RECT.left + PLOT_RECT.width}
              y2={PLOT_RECT.top + PLOT_RECT.height * (1 - t)}
              stroke="#FAF5EA"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.2"
            />
          ))}

          {/* X and Y Axes */}
          <motion.path
            d={`M ${PLOT_RECT.left} ${PLOT_RECT.top - 10} L ${PLOT_RECT.left} ${PLOT_RECT.top + PLOT_RECT.height} L ${PLOT_RECT.left + PLOT_RECT.width + 14} ${PLOT_RECT.top + PLOT_RECT.height}`}
            fill="none"
            stroke="#FAF5EA"
            strokeWidth="2.6"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.6 }}
          />
          {axisItems[0] && (() => {
            const [yLabel, xLabel] = axisItems[0].element.text.split('|').map((s) => s.trim());
            return (
              <g>
                <text
                  x={PLOT_RECT.left - 14}
                  y={PLOT_RECT.top + 8}
                  textAnchor="end"
                  fill="#F3E3B4"
                  fontFamily="Patrick Hand, sans-serif"
                  fontSize="16"
                >
                  {yLabel || 'Y'}
                </text>
                <text
                  x={PLOT_RECT.left + PLOT_RECT.width}
                  y={PLOT_RECT.top + PLOT_RECT.height + 28}
                  textAnchor="end"
                  fill="#F3E3B4"
                  fontFamily="Patrick Hand, sans-serif"
                  fontSize="16"
                >
                  {xLabel || 'X'}
                </text>
              </g>
            );
          })()}

          {/* Animated Curves */}
          {curveItems.map((item, idx) => {
            const pts = item.element.points ?? [
              { x: 10, y: idx === 0 ? 80 : 20 },
              { x: 50, y: 50 },
              { x: 90, y: idx === 0 ? 20 : 80 },
            ];
            const pathD = buildSmoothCurvePath(pts, PLOT_RECT);
            const palette = CHALK_TONE_PALETTE[item.element.tone];
            const show = revealed.has(item.element.id);
            const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
            const lastPt = pts[pts.length - 1];
            const lx = PLOT_RECT.left + (lastPt.x / 100) * PLOT_RECT.width;
            const ly = PLOT_RECT.top + (lastPt.y / 100) * PLOT_RECT.height;

            return (
              <g key={item.element.id} data-element-id={item.element.id}>
                <motion.path
                  d={pathD}
                  fill="none"
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 4.2 : 3.2}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1, opacity: 0.2 }}
                  animate={{ strokeDashoffset: show ? 0 : 1, opacity: show ? 1 : 0.15 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
                {show && item.element.text && (
                  <text
                    x={Math.min(lx + 8, BOARD_WIDTH - 24)}
                    y={Math.max(PLOT_RECT.top + 14, ly - 8)}
                    textAnchor={lx > BOARD_WIDTH - 140 ? 'end' : 'start'}
                    fill={palette.text}
                    fontFamily="Patrick Hand, sans-serif"
                    fontSize="16"
                  >
                    {item.element.text}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* --- TEMPLATE 3 & GENERAL: EXPLICIT ARROWS --- */}
      {!isTimeline &&
        arrowItems.map((item) => {
          const from = item.element.fromId ? byId.get(item.element.fromId) : undefined;
          const to = item.element.toId ? byId.get(item.element.toId) : undefined;
          if (!from || !to) return null;

          const show = revealed.has(item.element.id);
          const dx = to.cx - from.cx;
          const dy = to.cy - from.cy;
          const dist = Math.hypot(dx, dy) || 1;
          const startX = from.cx + (dx / dist) * (from.w / 2 + 4);
          const startY = from.cy + (dy / dist) * (Math.min(from.h / 2, 34) + 2);
          const endX = to.cx - (dx / dist) * (to.w / 2 + 8);
          const endY = to.cy - (dy / dist) * (Math.min(to.h / 2, 34) + 6);
          const midX = (startX + endX) / 2;
          const midY = (startY + endY) / 2 - 12;

          return (
            <g key={item.element.id} data-element-id={item.element.id}>
              <motion.line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke="#F3E3B4"
                strokeWidth="2.8"
                strokeLinecap="round"
                markerEnd="url(#chalk-arrow-head)"
                pathLength={1}
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1, opacity: 0.15 }}
                animate={{ strokeDashoffset: show ? 0 : 1, opacity: show ? 1 : 0.15 }}
                transition={{ duration: 0.55 }}
              />
              {show && item.element.text && (
                <text
                  x={midX}
                  y={midY}
                  textAnchor="middle"
                  fill="#F3E3B4"
                  fontFamily="Patrick Hand, sans-serif"
                  fontSize="14"
                >
                  {item.element.text}
                </text>
              )}
            </g>
          );
        })}

      {/* Auto connectors if cause_effect_chain omitted explicit arrows */}
      {autoArrows.map((conn) => (
        <motion.line
          key={conn.id}
          x1={conn.from.cx + conn.from.w / 2 + 4}
          y1={conn.from.cy}
          x2={conn.to.cx - conn.to.w / 2 - 8}
          y2={conn.to.cy}
          stroke="#F3E3B4"
          strokeWidth="2.6"
          markerEnd="url(#chalk-arrow-head)"
          pathLength={1}
          strokeDasharray="1"
          initial={{ strokeDashoffset: 1 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 0.6 }}
        />
      ))}

      {/* --- NODES (Boxes, Cards, Circles) for non-timeline scenes --- */}
      {!isTimeline &&
        nodeItems.map((item) => {
          const palette = CHALK_TONE_PALETTE[item.element.tone];
          const show = revealed.has(item.element.id);
          const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
          const isPulsing = pulsing.has(item.element.id);

          return (
            <motion.g
              key={item.element.id}
              data-element-id={item.element.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{
                opacity: show ? 1 : 0.12,
                scale: isPulsing ? [1, 1.08, 1] : isActive ? 1.04 : 1,
              }}
              transition={{ duration: isPulsing ? 0.8 : 0.35, repeat: isPulsing ? Infinity : 0 }}
              style={{ transformOrigin: `${item.cx}px ${item.cy}px` }}
            >
              {item.element.kind === 'circle' ? (
                <ellipse
                  cx={item.cx}
                  cy={item.cy}
                  rx={item.w / 2}
                  ry={item.h / 2}
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.3}
                />
              ) : (
                <rect
                  x={item.cx - item.w / 2}
                  y={item.cy - item.h / 2}
                  width={item.w}
                  height={item.h}
                  rx={item.element.kind === 'card' ? 18 : 12}
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.3}
                />
              )}
              {renderChalkTextLines(
                item.lines,
                item.cx,
                item.cy,
                item.fontSize,
                palette.text,
                item.subLines,
                item.subFontSize,
              )}
            </motion.g>
          );
        })}

      {/* --- STANDALONE LABELS --- */}
      {labelItems.map((item) => {
        const show = revealed.has(item.element.id);
        const palette = CHALK_TONE_PALETTE[item.element.tone];
        return (
          <motion.g
            key={item.element.id}
            data-element-id={item.element.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: show ? 1 : 0.15 }}
            transition={{ duration: 0.35 }}
          >
            {renderChalkTextLines(item.lines, item.cx, item.cy, item.fontSize, palette.text)}
          </motion.g>
        );
      })}
    </svg>
  );
}
