import { z } from 'zod';

/**
 * Shared API & Domain Contract for LOOM.
 * Expanded in Phase 2 (Gemma Worker contract) and Phase 4 (full Scene DSL).
 */

export const ProfessorPoseSchema = z.enum([
  'idle',
  'thinking',
  'writing',
  'pointing',
  'celebrating',
  'encouraging',
  'sleepy',
  'kind-sad',
]);
export type ProfessorPose = z.infer<typeof ProfessorPoseSchema>;

export const SceneTemplateTypeSchema = z.enum([
  'timeline',
  'cause_effect_chain',
  'flowchart',
  'process_steps',
  'comparison_table',
  'curve_graph',
  'concept_map',
  'map_arrows',
  'definition_cards',
  'character_graph',
]);
export type SceneTemplateType = z.infer<typeof SceneTemplateTypeSchema>;

export const GemmaPartSchema = z.union([
  z.object({
    type: z.literal('text'),
    text: z.string(),
  }),
  z.object({
    type: z.literal('image'),
    mimeType: z.string(),
    data: z.string(), // base64 without data: prefix
  }),
]);
export type GemmaPart = z.infer<typeof GemmaPartSchema>;

export const GemmaRequestSchema = z.object({
  task: z.string().min(1),
  systemPrompt: z.string().optional(),
  parts: z.array(GemmaPartSchema).min(1),
  responseSchemaName: z.string().optional(),
  tools: z.array(z.record(z.unknown())).optional(),
  thinking: z.boolean().optional(),
});
export type GemmaRequest = z.infer<typeof GemmaRequestSchema>;

/**
 * Palette tokens from Stitch project 15937979491095774562
 */
export const STITCH_COLORS = {
  primary: '#004C4F',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D2EFF0',
  onPrimaryContainer: '#003739',
  secondary: '#426655',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D7EDE0',
  onSecondaryContainer: '#1A3B2B',
  tertiary: '#316387',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#DBEAF7',
  onTertiaryContainer: '#0D3552',
  butterYellow: '#F3E3B4',
  onButterYellow: '#3B2F0E',
  chalkboard: '#2C4A3E',
  onChalkboard: '#FAF5EA',
  woodDesk: '#D9BC94',
  onWoodDesk: '#3A2714',
  background: '#FAF5EA',
  onBackground: '#143B3D',
  surface: '#FAF5EA',
  surfaceContainerLowest: '#FFFDF8',
  surfaceContainerLow: '#F5EFE2',
  surfaceContainer: '#EDE6D6',
  surfaceContainerHigh: '#E4DCC9',
  onSurface: '#143B3D',
  onSurfaceVariant: '#3E5D5F',
  outline: '#6E8586',
  outlineVariant: '#C9D3D0',
  error: '#B33A3A',
  onError: '#FFFFFF',
  errorContainer: '#FBE4E4',
  onErrorContainer: '#691919',
} as const;
