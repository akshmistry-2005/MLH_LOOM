import { Link } from 'react-router-dom';
import type { Scene } from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ScenePlayer } from '../components/ScenePlayer';

const SHOWCASE_SCENES: Scene[] = [
  {
    id: 'tpl-timeline',
    templateType: 'timeline',
    title: 'Timeline (History)',
    narration: 'Events unfold in chronological order.',
    durationHint: 8,
    elements: [
      { id: 't1', kind: 'box', text: '1789', subtext: 'Bastille Stormed', x: 18, y: 40, tone: 'butter', sourceQuote: '' },
      { id: 't2', kind: 'box', text: '1791', subtext: 'Constitution', x: 42, y: 65, tone: 'blue', sourceQuote: '' },
      { id: 't3', kind: 'box', text: '1792', subtext: 'Republic Formed', x: 66, y: 40, tone: 'sage', sourceQuote: '' },
      { id: 't4', kind: 'box', text: '1799', subtext: 'New Era', x: 86, y: 65, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['t1', 't2', 't3', 't4'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-cause',
    templateType: 'cause_effect_chain',
    title: 'Cause & Effect Chain',
    narration: 'Each event triggers the next.',
    durationHint: 8,
    elements: [
      { id: 'c1', kind: 'box', text: 'Sun Heats Ocean', x: 18, y: 52, width: 22, tone: 'butter', sourceQuote: '' },
      { id: 'c2', kind: 'box', text: 'Evaporation', x: 50, y: 52, width: 22, tone: 'sage', sourceQuote: '' },
      { id: 'c3', kind: 'box', text: 'Rain Clouds', x: 82, y: 52, width: 22, tone: 'blue', sourceQuote: '' },
      { id: 'ca1', kind: 'arrow', text: 'warms', fromId: 'c1', toId: 'c2', x: 34, y: 52, tone: 'chalk', sourceQuote: '' },
      { id: 'ca2', kind: 'arrow', text: 'rises', fromId: 'c2', toId: 'c3', x: 66, y: 52, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['c1', 'c2', 'c3', 'ca1', 'ca2'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-flowchart',
    templateType: 'flowchart',
    title: 'Flowchart (Civics)',
    narration: 'Bills pass through a decision checkpoint.',
    durationHint: 8,
    elements: [
      { id: 'f1', kind: 'box', text: 'Draft Bill', x: 18, y: 52, width: 20, tone: 'blue', sourceQuote: '' },
      { id: 'f2', kind: 'box', text: 'Passes Vote?', x: 50, y: 52, width: 22, tone: 'butter', sourceQuote: '' },
      { id: 'f3', kind: 'card', text: 'Becomes Law', x: 82, y: 36, width: 20, tone: 'sage', sourceQuote: '' },
      { id: 'f4', kind: 'card', text: 'Revise Bill', x: 82, y: 72, width: 20, tone: 'error', sourceQuote: '' },
      { id: 'fa1', kind: 'arrow', text: 'review', fromId: 'f1', toId: 'f2', x: 34, y: 52, tone: 'chalk', sourceQuote: '' },
      { id: 'fa2', kind: 'arrow', text: 'yes', fromId: 'f2', toId: 'f3', x: 66, y: 42, tone: 'chalk', sourceQuote: '' },
      { id: 'fa3', kind: 'arrow', text: 'no', fromId: 'f2', toId: 'f4', x: 66, y: 64, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['f1', 'f2', 'f3', 'f4', 'fa1', 'fa2', 'fa3'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-process',
    templateType: 'process_steps',
    title: 'Process Steps (Science)',
    narration: 'Four numbered stages in sequence.',
    durationHint: 8,
    elements: [
      { id: 'p1', kind: 'card', text: 'Observe', subtext: 'Ask a question', x: 15, y: 50, tone: 'butter', sourceQuote: '' },
      { id: 'p2', kind: 'card', text: 'Hypothesize', subtext: 'Predict outcome', x: 38, y: 50, tone: 'sage', sourceQuote: '' },
      { id: 'p3', kind: 'card', text: 'Experiment', subtext: 'Collect data', x: 62, y: 50, tone: 'blue', sourceQuote: '' },
      { id: 'p4', kind: 'card', text: 'Conclude', subtext: 'Check evidence', x: 85, y: 50, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['p1', 'p2', 'p3', 'p4'], professorPose: 'writing' }],
  },
  {
    id: 'tpl-comparison',
    templateType: 'comparison_table',
    title: 'Comparison Table',
    narration: 'Compare two concepts side by side.',
    durationHint: 8,
    elements: [
      { id: 'ct1', kind: 'box', text: 'Mitosis', x: 25, y: 25, tone: 'butter', sourceQuote: '' },
      { id: 'ct2', kind: 'box', text: 'Meiosis', x: 75, y: 25, tone: 'butter', sourceQuote: '' },
      { id: 'ct3', kind: 'box', text: '2 Identical Cells', subtext: 'Growth & repair', x: 25, y: 50, tone: 'sage', sourceQuote: '' },
      { id: 'ct4', kind: 'box', text: '4 Unique Cells', subtext: 'Gametes', x: 75, y: 50, tone: 'blue', sourceQuote: '' },
      { id: 'ct5', kind: 'box', text: '1 Division', x: 25, y: 74, tone: 'sage', sourceQuote: '' },
      { id: 'ct6', kind: 'box', text: '2 Divisions', x: 75, y: 74, tone: 'blue', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-curve',
    templateType: 'curve_graph',
    title: 'Curve Graph (Economics)',
    narration: 'Supply and demand intersect at equilibrium.',
    durationHint: 8,
    elements: [
      { id: 'ax', kind: 'axis', text: 'Price | Quantity', x: 50, y: 50, tone: 'chalk', sourceQuote: '' },
      {
        id: 'cv1',
        kind: 'curve',
        text: 'Demand',
        x: 50,
        y: 50,
        tone: 'butter',
        points: [
          { x: 12, y: 18 },
          { x: 50, y: 50 },
          { x: 88, y: 82 },
        ],
        sourceQuote: '',
      },
      {
        id: 'cv2',
        kind: 'curve',
        text: 'Supply',
        x: 50,
        y: 50,
        tone: 'blue',
        points: [
          { x: 12, y: 82 },
          { x: 50, y: 50 },
          { x: 88, y: 18 },
        ],
        sourceQuote: '',
      },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['ax', 'cv1', 'cv2'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-concept',
    templateType: 'concept_map',
    title: 'Concept Map',
    narration: 'Related ideas connect radially to the core theme.',
    durationHint: 8,
    elements: [
      { id: 'cm0', kind: 'circle', text: 'Ecosystem', x: 50, y: 50, tone: 'butter', sourceQuote: '' },
      { id: 'cm1', kind: 'circle', text: 'Producers', x: 50, y: 20, tone: 'sage', sourceQuote: '' },
      { id: 'cm2', kind: 'circle', text: 'Consumers', x: 80, y: 50, tone: 'blue', sourceQuote: '' },
      { id: 'cm3', kind: 'circle', text: 'Decomposers', x: 50, y: 80, tone: 'wood', sourceQuote: '' },
      { id: 'cm4', kind: 'circle', text: 'Sunlight', x: 20, y: 50, tone: 'butter', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['cm0', 'cm1', 'cm2', 'cm3', 'cm4'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-map',
    templateType: 'map_arrows',
    title: 'Map Arrows (Schematic)',
    narration: 'Trade and migration routes link key regions.',
    durationHint: 8,
    elements: [
      { id: 'm1', kind: 'circle', text: 'Mediterranean', x: 24, y: 40, width: 18, tone: 'blue', sourceQuote: '' },
      { id: 'm2', kind: 'circle', text: 'Persia', x: 54, y: 60, width: 18, tone: 'butter', sourceQuote: '' },
      { id: 'm3', kind: 'circle', text: 'East Asia', x: 82, y: 38, width: 18, tone: 'sage', sourceQuote: '' },
      { id: 'ma1', kind: 'arrow', text: 'Silk Road', fromId: 'm1', toId: 'm2', x: 39, y: 50, tone: 'chalk', sourceQuote: '' },
      { id: 'ma2', kind: 'arrow', text: 'Caravans', fromId: 'm2', toId: 'm3', x: 68, y: 49, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['m1', 'm2', 'm3', 'ma1', 'ma2'], professorPose: 'pointing' }],
  },
  {
    id: 'tpl-defs',
    templateType: 'definition_cards',
    title: 'Definition Cards',
    narration: 'Key vocabulary terms on crisp index cards.',
    durationHint: 8,
    elements: [
      { id: 'd1', kind: 'card', text: 'Velocity', subtext: 'Speed with direction', x: 22, y: 36, tone: 'sage', sourceQuote: '' },
      { id: 'd2', kind: 'card', text: 'Inertia', subtext: 'Resists motion change', x: 50, y: 36, tone: 'blue', sourceQuote: '' },
      { id: 'd3', kind: 'card', text: 'Force', subtext: 'Mass × acceleration', x: 78, y: 36, tone: 'butter', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['d1', 'd2', 'd3'], professorPose: 'writing' }],
  },
  {
    id: 'tpl-chars',
    templateType: 'character_graph',
    title: 'Character Graph (Literature)',
    narration: 'Relationships link the key actors in a story.',
    durationHint: 8,
    elements: [
      { id: 'ch1', kind: 'circle', text: 'Romeo', x: 25, y: 50, tone: 'blue', sourceQuote: '' },
      { id: 'ch2', kind: 'circle', text: 'Juliet', x: 75, y: 50, tone: 'sage', sourceQuote: '' },
      { id: 'ch3', kind: 'circle', text: 'Friar', x: 50, y: 80, tone: 'butter', sourceQuote: '' },
      { id: 'cha1', kind: 'arrow', text: 'loves', fromId: 'ch1', toId: 'ch2', x: 50, y: 50, tone: 'chalk', sourceQuote: '' },
      { id: 'cha2', kind: 'arrow', text: 'advises', fromId: 'ch3', toId: 'ch1', x: 35, y: 65, tone: 'chalk', sourceQuote: '' },
      { id: 'cha3', kind: 'arrow', text: 'helps', fromId: 'ch3', toId: 'ch2', x: 65, y: 65, tone: 'chalk', sourceQuote: '' },
    ],
    steps: [{ at: 0, action: 'appear', targetIds: ['ch1', 'ch2', 'ch3', 'cha1', 'cha2', 'cha3'], professorPose: 'pointing' }],
  },
];

export function TemplateShowcasePage() {
  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="board" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm mb-2">
              Phase 6 • All 10 Scene Templates
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Chalkboard Template Library
            </h1>
          </div>
          <Link
            to="/lesson"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-body text-label-md"
          >
            Back to Stage
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {SHOWCASE_SCENES.map((scene) => (
            <div
              key={scene.id}
              className="rounded-xl bg-wood-desk p-2.5 border-2 border-outline-variant shadow-sm"
            >
              <ScenePlayer scene={scene} currentStepIndex={0} />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
