import {
  CheckpointTestSchema,
  GoalPlanSchema,
  recommendedCheckpointCount,
  type CheckpointQuestion,
  type GoalPlan,
} from '@loom/shared';
import {
  saveBadge,
  type BadgeRecord,
  type GoalRecord,
} from './db';
import { callGemmaJson } from './gemmaClient';
import type { DownscaledImageResult } from './imageUtils';

const BADGE_ICONS = ['biotech', 'wb_sunny', 'bolt', 'hub', 'psychology', 'science', 'auto_awesome', 'school'];
const BADGE_TONES: BadgeRecord['tone'][] = ['secondary', 'butter-yellow', 'tertiary', 'primary'];

export async function generateGoalPlan(params: {
  goal: string;
  totalDays: number;
  syllabusText?: string;
  syllabusImage?: DownscaledImageResult | null;
}): Promise<{ plan: GoalPlan; model: string }> {
  const targetCount = recommendedCheckpointCount(params.totalDays);

  const parts: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mimeType: DownscaledImageResult['mimeType']; data: string }
  > = [];

  if (params.syllabusImage) {
    parts.push({
      type: 'image',
      mimeType: params.syllabusImage.mimeType,
      data: params.syllabusImage.data,
    });
  }

  parts.push({
    type: 'text',
    text: `STUDY GOAL: ${params.goal}
TOTAL AVAILABLE DAYS: ${params.totalDays}
RECOMMENDED CHECKPOINT COUNT: ${targetCount} (minimum 4, about 1 checkpoint every 3 to 7 days)
${params.syllabusText?.trim() ? `OPTIONAL SYLLABUS PROVIDED:\n"""\n${params.syllabusText.trim()}\n"""` : 'No syllabus text provided — build a balanced plan from standard subject knowledge.'}

Return ONLY valid JSON:
{
  "goal": "${params.goal.replace(/"/g, "'")}",
  "totalDays": ${params.totalDays},
  "checkpoints": [
    {
      "id": "cp1",
      "order": 1,
      "title": "Short checkpoint title",
      "topics": ["Topic 1", "Topic 2", "Topic 3"],
      "estimatedDays": 5,
      "outcome": "Clear learning outcome sentence"
    }
  ]
}`,
  });

  const res = await callGemmaJson({
    task: 'goal_plan',
    systemPrompt:
      'You are Professor Loom creating a calm, structured study roadmap from your own knowledge plus any syllabus provided. Make sure checkpoint estimatedDays sum roughly to totalDays and create at least 4 ordered checkpoints. Return ONLY valid JSON.',
    parts,
    schema: GoalPlanSchema,
    responseSchemaName: 'GoalPlan',
  });

  return { plan: res.data, model: res.model };
}

export async function generateCheckpointQuestions(params: {
  goal: string;
  checkpointTitle: string;
  topics: string[];
  syllabusText?: string;
  avoidQuestions?: string[];
}): Promise<{ questions: CheckpointQuestion[]; model: string }> {
  const avoidBlock =
    params.avoidQuestions && params.avoidQuestions.length > 0
      ? `\nDO NOT repeat these previous questions:\n- ${params.avoidQuestions.slice(0, 10).join('\n- ')}`
      : '';

  const res = await callGemmaJson({
    task: 'checkpoint_test_10q',
    systemPrompt: `You are Professor Loom writing a rigorous, fair 10-question multiple-choice checkpoint quiz.
CRITICAL RULES:
- Return EXACTLY 10 questions (count MUST be 10).
- Each question MUST have EXACTLY 4 distinct options.
- Exactly ONE option is correct (correctIndex is 0, 1, 2, or 3).
- Include a short friendly "explanation" and the "topic" for every question.
- Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "Clear question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why Option A is correct.",
      "topic": "Specific topic"
    }
  ]
}`,
    parts: [
      {
        type: 'text',
        text: `STUDY GOAL: ${params.goal}
CHECKPOINT: ${params.checkpointTitle}
TOPICS: ${params.topics.join(', ')}
${params.syllabusText ? `SYLLABUS NOTES:\n${params.syllabusText.slice(0, 2000)}` : ''}${avoidBlock}

Generate EXACTLY 10 distinct multiple-choice questions.`,
      },
    ],
    schema: CheckpointTestSchema,
    responseSchemaName: 'CheckpointTest',
  });

  return { questions: res.data.questions, model: res.model };
}

export async function ensureBadgesForGoal(goal: GoalRecord): Promise<BadgeRecord[]> {
  const created: BadgeRecord[] = [];
  for (let i = 0; i < goal.checkpoints.length; i++) {
    const cp = goal.checkpoints[i];
    const badge: BadgeRecord = {
      id: `badge_${goal.id}_${cp.id}`,
      goalId: goal.id,
      checkpointId: cp.id,
      title: cp.title,
      subtitle: `Checkpoint ${cp.order}`,
      icon: BADGE_ICONS[i % BADGE_ICONS.length],
      tone: BADGE_TONES[i % BADGE_TONES.length],
      unlocked: cp.status === 'completed',
      unlockedAt: cp.status === 'completed' ? Date.now() : undefined,
      score: cp.bestScore,
    };
    await saveBadge(badge);
    created.push(badge);
  }
  return created;
}

/** Starter goal matching Stitch Screen 5 ("AP Biology Midterm" — 5 checkpoints). */
export function buildStarterGoalRecord(): GoalRecord {
  const now = Date.now();
  return {
    id: 'goal_ap_bio',
    goal: 'AP Biology Midterm',
    totalDays: 28,
    checkpoints: [
      {
        id: 'cp1',
        order: 1,
        title: 'Cell Structure',
        topics: ['Organelles & Membranes', 'Prokaryote vs Eukaryote', 'Active Transport'],
        estimatedDays: 4,
        outcome: 'Explain how membranes and organelles keep cells organized.',
        status: 'completed',
        bestScore: 90,
      },
      {
        id: 'cp2',
        order: 2,
        title: 'Photosynthesis',
        topics: ['Light Reactions', 'Chloroplast Anatomy', 'Calvin Cycle'],
        estimatedDays: 5,
        outcome: 'Trace how sunlight, water, and CO2 become glucose and oxygen.',
        status: 'completed',
        bestScore: 100,
      },
      {
        id: 'cp3',
        order: 3,
        title: 'Cellular Respiration',
        topics: ['Glycolysis & Pyruvate', 'Krebs Cycle Steps', 'ATP Synthase Yield'],
        estimatedDays: 5,
        outcome: 'Compare glycolysis, Krebs cycle, and oxidative phosphorylation.',
        status: 'unlocked',
      },
      {
        id: 'cp4',
        order: 4,
        title: 'Mitosis & Meiosis',
        topics: ['Cell Cycle Phases', 'Crossing Over', 'Gamete Formation'],
        estimatedDays: 6,
        outcome: 'Distinguish identical somatic division from genetic recombination.',
        status: 'locked',
      },
      {
        id: 'cp5',
        order: 5,
        title: 'Genetics & DNA Review',
        topics: ['Punnett Squares', 'DNA Replication', 'Transcription & Translation'],
        estimatedDays: 8,
        outcome: 'Predict inheritance ratios and explain gene expression.',
        status: 'locked',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

/** Exact 10 starter AP Biology questions for Cellular Respiration (offline demo backup). */
export const STARTER_CP3_QUESTIONS: CheckpointQuestion[] = [
  {
    question: 'Where does glycolysis take place inside the cell?',
    options: ['In the cytoplasm', 'Inside the nucleus', 'In the cell wall', 'Inside the vacuole'],
    correctIndex: 0,
    explanation: 'Glycolysis occurs in the cytoplasm without requiring oxygen.',
    topic: 'Glycolysis & Pyruvate',
  },
  {
    question: 'Which molecule is the main energy currency produced by respiration?',
    options: ['Glucose', 'ATP', 'Starch', 'Nitrogen'],
    correctIndex: 1,
    explanation: 'ATP (adenosine triphosphate) stores and transfers usable cellular energy.',
    topic: 'ATP Synthase Yield',
  },
  {
    question: 'Which organelle hosts the Krebs cycle?',
    options: ['Ribosome', 'Golgi body', 'Mitochondrion', 'Lysosome'],
    correctIndex: 2,
    explanation: 'The Krebs cycle runs inside the mitochondrial matrix.',
    topic: 'Krebs Cycle Steps',
  },
  {
    question: 'What gas is required for aerobic cellular respiration?',
    options: ['Helium', 'Oxygen', 'Methane', 'Argon'],
    correctIndex: 1,
    explanation: 'Oxygen acts as the final electron acceptor in the electron transport chain.',
    topic: 'ATP Synthase Yield',
  },
  {
    question: 'How many net ATP molecules are made directly in glycolysis?',
    options: ['2 ATP', '18 ATP', '38 ATP', '100 ATP'],
    correctIndex: 0,
    explanation: 'Glycolysis invests 2 ATP and makes 4 ATP, yielding 2 net ATP per glucose.',
    topic: 'Glycolysis & Pyruvate',
  },
  {
    question: 'What is glucose broken down into at the end of glycolysis?',
    options: ['Cellulose', 'Pyruvate', 'Amino acids', 'Chlorophyll'],
    correctIndex: 1,
    explanation: 'One 6-carbon glucose splits into two 3-carbon pyruvate molecules.',
    topic: 'Glycolysis & Pyruvate',
  },
  {
    question: 'Which process occurs in human muscle cells when oxygen is absent?',
    options: ['Photosynthesis', 'Lactic acid fermentation', 'Transpiration', 'Osmosis'],
    correctIndex: 1,
    explanation: 'Lactic acid fermentation regenerates NAD+ so glycolysis can continue briefly.',
    topic: 'Glycolysis & Pyruvate',
  },
  {
    question: 'Which enzyme spins like a tiny turbine to synthesize ATP?',
    options: ['Amylase', 'ATP Synthase', 'Catalase', 'Lipase'],
    correctIndex: 1,
    explanation: 'Protons flowing through ATP synthase drive phosphorylation of ADP into ATP.',
    topic: 'ATP Synthase Yield',
  },
  {
    question: 'What waste gas is released from the Krebs cycle?',
    options: ['Carbon dioxide', 'Hydrogen', 'Neon', 'Ozone'],
    correctIndex: 0,
    explanation: 'Breaking carbon bonds releases CO2, which we exhale.',
    topic: 'Krebs Cycle Steps',
  },
  {
    question: 'Roughly how many total ATP molecules come from one glucose molecule?',
    options: ['4–6 ATP', '30–32 ATP', '200 ATP', '1 ATP'],
    correctIndex: 1,
    explanation: 'Aerobic respiration yields about 30–32 ATP per glucose molecule.',
    topic: 'ATP Synthase Yield',
  },
];
