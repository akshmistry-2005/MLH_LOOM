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
  const pulsing = new Set<string>();

  const clampedIdx = Math.min(currentStepIndex, Math.max(0, scene.steps.length - 1));
  for (let i = 0; i <= clampedIdx; i++) {
    const step = scene.steps[i];
    if (!step) continue;
    for (const id of step.targetIds) {
      revealed.add(id);
      if (i === clampedIdx) {
        active.add(id);
        if (step.action === 'pulse') pulsing.add(id);
      }
    }
  }

  if (clampedIdx >= scene.steps.length - 1) {
    scene.elements.forEach((el) => revealed.add(el.id));
  }
  scene.elements.forEach((el) => {
    if (el.kind === 'axis') revealed.add(el.id);
  });

  return { revealed, active, pulsing };
}

function renderChalkTextLines(
  lines: string[],
  x: number,
  yCenter: number,
  fontSize: number,
  color: string,
  subLines: string[] = [],
  subFontSize = 13,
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
  const tpl = scene.templateType;

  const nodeItems = laidOut.filter(
    (item) =>
      item.element.kind === 'box' ||
      item.element.kind === 'card' ||
      item.element.kind === 'circle',
  );
  const arrowItems = laidOut.filter((item) => item.element.kind === 'arrow');
  const curveItems = laidOut.filter((item) => item.element.kind === 'curve');
  const axisItems = laidOut.filter((item) => item.element.kind === 'axis');
  const labelItems = laidOut.filter(
    (item) => item.element.kind === 'label' || item.element.kind === 'icon',
  );

  const usesCustomLayout =
    tpl === 'timeline' ||
    tpl === 'process_steps' ||
    tpl === 'comparison_table' ||
    tpl === 'concept_map' ||
    tpl === 'definition_cards' ||
    tpl === 'character_graph';

  const autoArrows =
    (tpl === 'cause_effect_chain' || tpl === 'flowchart') &&
    arrowItems.length === 0 &&
    nodeItems.length > 1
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
      data-template-type={tpl}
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

      {/* Chalkboard Base */}
      <rect x="0" y="0" width={BOARD_WIDTH} height={BOARD_HEIGHT} rx="14" fill="#2C4A3E" />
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

      {/* Scene Title */}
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
        transition={{ duration: 0.4 }}
      >
        {scene.title}
      </motion.text>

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
        {tpl.replace(/_/g, ' ').toUpperCase()}
      </text>

      {/* --- 1. TIMELINE --- */}
      {tpl === 'timeline' && nodeItems.length > 0 && (
        <g>
          <motion.line
            x1="60"
            y1="224"
            x2={BOARD_WIDTH - 60}
            y2="224"
            stroke="#FAF5EA"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            initial={{ strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.7 }}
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
            const boxY = above ? 140 : 308;
            return (
              <motion.g
                key={item.element.id}
                data-element-id={item.element.id}
                initial={{ opacity: 0, y: above ? -12 : 12 }}
                animate={{ opacity: show ? 1 : 0.14, y: 0, scale: isActive ? 1.04 : 1 }}
                transition={{ duration: 0.35 }}
                style={{ transformOrigin: `${dotX}px ${boxY}px` }}
              >
                <line
                  x1={dotX}
                  y1={224}
                  x2={dotX}
                  y2={above ? boxY + item.h / 2 : boxY - item.h / 2}
                  stroke={palette.stroke}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <circle
                  cx={dotX}
                  cy={224}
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
                  fill="#2C4A3E"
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

      {/* --- 2. PROCESS STEPS (numbered 1..N cards with connecting arcs) --- */}
      {tpl === 'process_steps' && nodeItems.length > 0 && (
        <g>
          {nodeItems.map((item, idx) => {
            const count = nodeItems.length;
            const slotW = Math.min(168, (BOARD_WIDTH - 100) / Math.max(1, count) - 18);
            const totalW = count * slotW + (count - 1) * 26;
            const cx = (BOARD_WIDTH - totalW) / 2 + idx * (slotW + 26) + slotW / 2;
            const cy = 228;
            const cardH = Math.max(120, item.h + 24);
            const palette = CHALK_TONE_PALETTE[item.element.tone];
            const show = revealed.has(item.element.id);
            const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
            const nextCx = cx + slotW + 26;

            return (
              <motion.g
                key={item.element.id}
                data-element-id={item.element.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: show ? 1 : 0.14, y: 0, scale: isActive ? 1.04 : 1 }}
                transition={{ duration: 0.35 }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
              >
                {idx < count - 1 && (
                  <motion.path
                    d={`M ${cx + slotW / 2 + 2} ${cy} Q ${(cx + nextCx) / 2} ${cy - 34} ${nextCx - slotW / 2 - 6} ${cy}`}
                    fill="none"
                    stroke="#F3E3B4"
                    strokeWidth="2.4"
                    strokeDasharray="5 4"
                    markerEnd="url(#chalk-arrow-head)"
                  />
                )}
                <rect
                  x={cx - slotW / 2}
                  y={cy - cardH / 2}
                  width={slotW}
                  height={cardH}
                  rx="16"
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.2}
                />
                <circle
                  cx={cx}
                  cy={cy - cardH / 2}
                  r="17"
                  fill="#F3E3B4"
                  stroke="#2C4A3E"
                  strokeWidth="2.5"
                />
                <text
                  x={cx}
                  y={cy - cardH / 2 + 5}
                  textAnchor="middle"
                  fill="#3B2F0E"
                  fontFamily="Baloo 2, sans-serif"
                  fontSize="16"
                  fontWeight="700"
                >
                  {idx + 1}
                </text>
                {renderChalkTextLines(
                  item.lines,
                  cx,
                  cy + 8,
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

      {/* --- 3. COMPARISON TABLE (2-column chalk T-chart) --- */}
      {tpl === 'comparison_table' && nodeItems.length > 0 && (
        <g>
          {/* Outer frame & center divider (clear of title) */}
          <rect
            x="56"
            y="84"
            width={BOARD_WIDTH - 112}
            height="298"
            rx="14"
            fill="rgba(250,245,234,0.05)"
            stroke="#FAF5EA"
            strokeWidth="2.2"
          />
          <line x1={BOARD_WIDTH / 2} y1="84" x2={BOARD_WIDTH / 2} y2="382" stroke="#F3E3B4" strokeWidth="2.4" />
          <line x1="56" y1="134" x2={BOARD_WIDTH - 56} y2="134" stroke="#FAF5EA" strokeWidth="1.8" opacity="0.6" />

          {nodeItems.slice(0, 6).map((item, idx) => {
            const isHeader = idx < 2;
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const colW = (BOARD_WIDTH - 112) / 2;
            const cx = 56 + col * colW + colW / 2;
            const cy = isHeader ? 110 : 186 + (row - 1) * 90;
            const palette = CHALK_TONE_PALETTE[item.element.tone];
            const show = revealed.has(item.element.id);
            const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
            return (
              <motion.g
                key={item.element.id}
                data-element-id={item.element.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: show ? 1 : 0.14 }}
                transition={{ duration: 0.35 }}
              >
                {!isHeader && (
                  <rect
                    x={cx - colW / 2 + 18}
                    y={cy - 34}
                    width={colW - 36}
                    height="68"
                    rx="12"
                    fill={palette.fill}
                    stroke={isActive ? '#F3E3B4' : palette.stroke}
                    strokeWidth={isActive ? 3 : 1.8}
                  />
                )}
                {renderChalkTextLines(
                  item.lines,
                  cx,
                  cy,
                  isHeader ? 20 : 16,
                  isHeader ? '#F3E3B4' : palette.text,
                  isHeader ? [] : item.subLines,
                  12,
                )}
              </motion.g>
            );
          })}
        </g>
      )}

      {/* --- 4. CONCEPT MAP (Central hub + radial spokes) --- */}
      {tpl === 'concept_map' && nodeItems.length > 0 && (() => {
        const hub = nodeItems[0];
        const satellites = nodeItems.slice(1);
        const hubX = BOARD_WIDTH / 2;
        const hubY = 238;
        return (
          <g>
            {/* Spoke lines drawn FIRST so opaque node backing cleanly covers intersections */}
            {satellites.map((sat, idx) => {
              const angle = (idx / Math.max(1, satellites.length)) * Math.PI * 2 - Math.PI / 2;
              const sx = hubX + Math.cos(angle) * 238;
              const sy = hubY + Math.sin(angle) * 108;
              return (
                <line
                  key={`spoke-${sat.element.id}`}
                  x1={hubX}
                  y1={hubY}
                  x2={sx}
                  y2={sy}
                  stroke="#F3E3B4"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  opacity="0.85"
                />
              );
            })}
            {satellites.map((sat, idx) => {
              const angle = (idx / Math.max(1, satellites.length)) * Math.PI * 2 - Math.PI / 2;
              const sx = hubX + Math.cos(angle) * 238;
              const sy = hubY + Math.sin(angle) * 108;
              const palette = CHALK_TONE_PALETTE[sat.element.tone];
              const show = revealed.has(sat.element.id);
              const isActive = active.has(sat.element.id) || highlightSet.has(sat.element.id);
              return (
                <motion.g
                  key={sat.element.id}
                  data-element-id={sat.element.id}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: show ? 1 : 0.14, scale: isActive ? 1.05 : 1 }}
                  transition={{ duration: 0.35 }}
                  style={{ transformOrigin: `${sx}px ${sy}px` }}
                >
                  <ellipse cx={sx} cy={sy} rx="78" ry="38" fill="#2C4A3E" />
                  <ellipse
                    cx={sx}
                    cy={sy}
                    rx="78"
                    ry="38"
                    fill={palette.fill}
                    stroke={isActive ? '#F3E3B4' : palette.stroke}
                    strokeWidth={isActive ? 3.2 : 2.2}
                  />
                  {renderChalkTextLines(sat.lines, sx, sy, 15, palette.text, sat.subLines, 12)}
                </motion.g>
              );
            })}
            {/* Center Hub */}
            <motion.g
              data-element-id={hub.element.id}
              animate={{ scale: active.has(hub.element.id) || highlightSet.has(hub.element.id) ? 1.06 : 1 }}
              style={{ transformOrigin: `${hubX}px ${hubY}px` }}
            >
              <ellipse cx={hubX} cy={hubY} rx="92" ry="48" fill="#2C4A3E" />
              <ellipse
                cx={hubX}
                cy={hubY}
                rx="92"
                ry="48"
                fill="rgba(243,227,180,0.22)"
                stroke="#F3E3B4"
                strokeWidth="3.2"
              />
              {renderChalkTextLines(hub.lines, hubX, hubY, 19, '#F3E3B4', hub.subLines, 12)}
            </motion.g>
          </g>
        );
      })()}

      {/* --- 5. DEFINITION CARDS (Grid of chalk index cards) --- */}
      {tpl === 'definition_cards' && nodeItems.length > 0 && (
        <g>
          {nodeItems.slice(0, 6).map((item, idx) => {
            const count = Math.min(6, nodeItems.length);
            const cols = count <= 2 ? count : count === 4 ? 2 : 3;
            const rows = Math.ceil(count / cols);
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cardW = cols === 2 ? 300 : 218;
            const cardH = rows === 1 ? 190 : 136;
            const gapX = 24;
            const gapY = 22;
            const startX = (BOARD_WIDTH - (cols * cardW + (cols - 1) * gapX)) / 2;
            const startY = (BOARD_HEIGHT + 30 - (rows * cardH + (rows - 1) * gapY)) / 2;
            const x = startX + col * (cardW + gapX);
            const y = startY + row * (cardH + gapY);
            const palette = CHALK_TONE_PALETTE[item.element.tone];
            const show = revealed.has(item.element.id);
            const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
            return (
              <motion.g
                key={item.element.id}
                data-element-id={item.element.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: show ? 1 : 0.14, y: 0 }}
                transition={{ duration: 0.35 }}
              >
                <rect
                  x={x}
                  y={y}
                  width={cardW}
                  height={cardH}
                  rx="14"
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.2}
                />
                <rect x={x + 12} y={y + 12} width={cardW - 24} height="6" rx="3" fill="#F3E3B4" opacity="0.8" />
                {renderChalkTextLines(
                  item.lines,
                  x + cardW / 2,
                  y + cardH / 2 + 6,
                  18,
                  palette.text,
                  item.subLines,
                  13,
                )}
              </motion.g>
            );
          })}
        </g>
      )}

      {/* --- 6. CHARACTER GRAPH (Actor circles with relation pills) --- */}
      {tpl === 'character_graph' && nodeItems.length > 0 && (() => {
        const positions = nodeItems.map((_, idx) => {
          const count = nodeItems.length;
          if (count === 1) return { x: BOARD_WIDTH / 2, y: 240 };
          const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
          return {
            x: BOARD_WIDTH / 2 + Math.cos(angle) * (count <= 2 ? 185 : 220),
            y: 242 + Math.sin(angle) * (count <= 2 ? 0 : 96),
          };
        });
        const posById = new Map<string, { x: number; y: number }>();
        nodeItems.forEach((n, i) => posById.set(n.element.id, positions[i]));

        return (
          <g>
            {/* Relationship lines drawn FIRST so opaque circles cover line ends */}
            {arrowItems.map((arr) => {
              const from = arr.element.fromId ? posById.get(arr.element.fromId) : undefined;
              const to = arr.element.toId ? posById.get(arr.element.toId) : undefined;
              if (!from || !to) return null;
              return (
                <line
                  key={`cl-${arr.element.id}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#F3E3B4"
                  strokeWidth="2.4"
                  opacity="0.85"
                />
              );
            })}
            {nodeItems.map((item, idx) => {
              const p = positions[idx];
              const palette = CHALK_TONE_PALETTE[item.element.tone];
              const show = revealed.has(item.element.id);
              const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
              return (
                <motion.g
                  key={item.element.id}
                  data-element-id={item.element.id}
                  animate={{ opacity: show ? 1 : 0.14, scale: isActive ? 1.07 : 1 }}
                  style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                >
                  <circle cx={p.x} cy={p.y} r="44" fill="#2C4A3E" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="44"
                    fill={palette.fill}
                    stroke={isActive ? '#F3E3B4' : palette.stroke}
                    strokeWidth={isActive ? 3.4 : 2.4}
                  />
                  <text x={p.x} y={p.y - 12} textAnchor="middle" fill="#F3E3B4" fontFamily="Patrick Hand, sans-serif" fontSize="18">
                    {(item.element.text || '?').slice(0, 1).toUpperCase()}
                  </text>
                  {renderChalkTextLines(item.lines, p.x, p.y + 10, 14, palette.text, item.subLines, 11)}
                </motion.g>
              );
            })}
            {/* Relation pills drawn on top of line midpoints */}
            {arrowItems.map((arr) => {
              const from = arr.element.fromId ? posById.get(arr.element.fromId) : undefined;
              const to = arr.element.toId ? posById.get(arr.element.toId) : undefined;
              if (!from || !to || !arr.element.text) return null;
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;
              return (
                <g key={`pill-${arr.element.id}`}>
                  <rect x={mx - 40} y={my - 12} width="80" height="24" rx="12" fill="#2C4A3E" stroke="#F3E3B4" strokeWidth="1.5" />
                  <text x={mx} y={my + 4} textAnchor="middle" fill="#F3E3B4" fontFamily="Nunito, sans-serif" fontSize="11" fontWeight="700">
                    {arr.element.text.slice(0, 14)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* --- 7. MAP ARROWS subtle schematic grid backdrop --- */}
      {tpl === 'map_arrows' && (
        <g opacity="0.22">
          {[140, 260, 380, 500, 620].map((gx) => (
            <line key={`mv-${gx}`} x1={gx} y1="68" x2={gx} y2="378" stroke="#DBEAF7" strokeDasharray="3 8" />
          ))}
          {[130, 220, 310].map((gy) => (
            <line key={`mh-${gy}`} x1="56" y1={gy} x2="744" y2={gy} stroke="#DBEAF7" strokeDasharray="3 8" />
          ))}
          <text x="86" y="102" fill="#F3E3B4" fontFamily="Patrick Hand, sans-serif" fontSize="16">
            N ↑
          </text>
        </g>
      )}

      {/* --- 8. CURVE GRAPH AXES & CURVES --- */}
      {(tpl === 'curve_graph' || axisItems.length > 0 || curveItems.length > 0) && (
        <g>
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
                <text x={PLOT_RECT.left - 14} y={PLOT_RECT.top + 8} textAnchor="end" fill="#F3E3B4" fontFamily="Patrick Hand, sans-serif" fontSize="16">
                  {yLabel || 'Y'}
                </text>
                <text x={PLOT_RECT.left + PLOT_RECT.width} y={PLOT_RECT.top + PLOT_RECT.height + 28} textAnchor="end" fill="#F3E3B4" fontFamily="Patrick Hand, sans-serif" fontSize="16">
                  {xLabel || 'X'}
                </text>
              </g>
            );
          })()}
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
                  transition={{ duration: 0.85, ease: 'easeOut' }}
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

      {/* --- 9. EXPLICIT ARROWS for cause_effect_chain, flowchart, map_arrows, curve_graph --- */}
      {!usesCustomLayout &&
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
          const isMap = tpl === 'map_arrows';

          return (
            <g key={item.element.id} data-element-id={item.element.id}>
              <motion.path
                d={
                  isMap
                    ? `M ${startX} ${startY} Q ${midX} ${midY - 26} ${endX} ${endY}`
                    : `M ${startX} ${startY} L ${endX} ${endY}`
                }
                fill="none"
                stroke="#F3E3B4"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={isMap ? '7 5' : undefined}
                markerEnd="url(#chalk-arrow-head)"
                initial={{ opacity: 0.15 }}
                animate={{ opacity: show ? 1 : 0.15 }}
                transition={{ duration: 0.45 }}
              />
              {show && item.element.text && (
                <text x={midX} y={isMap ? midY - 20 : midY} textAnchor="middle" fill="#F3E3B4" fontFamily="Patrick Hand, sans-serif" fontSize="14">
                  {item.element.text}
                </text>
              )}
            </g>
          );
        })}

      {!usesCustomLayout &&
        autoArrows.map((conn) => (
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
            transition={{ duration: 0.55 }}
          />
        ))}

      {/* --- 10. STANDARD NODES (cause_effect_chain, flowchart, map_arrows, curve_graph) --- */}
      {!usesCustomLayout &&
        nodeItems.map((item) => {
          const palette = CHALK_TONE_PALETTE[item.element.tone];
          const show = revealed.has(item.element.id);
          const isActive = active.has(item.element.id) || highlightSet.has(item.element.id);
          const isPulsing = pulsing.has(item.element.id);
          const isDiamond = tpl === 'flowchart' && item.element.text.includes('?');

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
              {isDiamond ? (
                <polygon
                  points={`${item.cx},${item.cy - item.h * 0.62} ${item.cx + item.w * 0.56},${item.cy} ${item.cx},${item.cy + item.h * 0.62} ${item.cx - item.w * 0.56},${item.cy}`}
                  fill={palette.fill}
                  stroke={isActive ? '#F3E3B4' : palette.stroke}
                  strokeWidth={isActive ? 3.2 : 2.3}
                />
              ) : item.element.kind === 'circle' ? (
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

      {/* Standalone labels */}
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
