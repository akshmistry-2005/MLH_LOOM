import { z } from 'zod';

/* --- Goal Planner Schema --- */

export const GoalCheckpointPlanSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(2),
  topics: z.array(z.string().min(1)).min(2).max(8),
  estimatedDays: z.number().int().min(1).max(30),
  outcome: z.string().min(5),
});
export type GoalCheckpointPlan = z.infer<typeof GoalCheckpointPlanSchema>;

export const GoalPlanSchema = z.object({
  goal: z.string().min(2),
  totalDays: z.number().int().min(4).max(365),
  checkpoints: z.array(GoalCheckpointPlanSchema).min(4).max(16),
});
export type GoalPlan = z.infer<typeof GoalPlanSchema>;

/* --- Checkpoint Test Schema (EXACTLY 10 MCQs, single correct answer) --- */

export const CheckpointQuestionSchema = z
  .object({
    question: z.string().min(6),
    options: z.array(z.string().min(1)).length(4),
    correctIndex: z.number().int().min(0).max(3),
    explanation: z.string().min(5),
    topic: z.string().min(1),
  })
  .refine(
    (q) => new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4,
    { message: 'Each question must have 4 distinct options.' },
  );
export type CheckpointQuestion = z.infer<typeof CheckpointQuestionSchema>;

export const CheckpointTestSchema = z.object({
  questions: z.array(CheckpointQuestionSchema).length(10),
});
export type CheckpointTest = z.infer<typeof CheckpointTestSchema>;

export const PASS_MARK_PERCENT = 80;
export const PASS_MARK_COUNT = 8;
export const TOTAL_TEST_QUESTIONS = 10;

/** Computes recommended checkpoint count (~1 per 3-7 days, minimum 4, max 12). */
export function recommendedCheckpointCount(totalDays: number): number {
  const clamped = Math.max(7, Math.min(365, Math.round(totalDays)));
  return Math.max(4, Math.min(12, Math.round(clamped / 5)));
}
