import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface LessonDraftOrFull {
  id: string;
  title: string;
  subject: string;
  sourceText: string;
  language: string;
  imagePreviewDataUrl?: string;
  imageMimeType?: string;
  imageBase64?: string;
  status: 'draft' | 'generating' | 'ready' | 'error';
  createdAt: number;
  updatedAt: number;
  /** Expanded in Phase 4–5 with conceptGraph, storyboard, critiqueLog */
  conceptGraph?: unknown;
  storyboard?: unknown;
  critiqueLog?: unknown[];
}

export interface NotebookRecord {
  id: string;
  title: string;
  colorToken: 'secondary' | 'tertiary' | 'butter-yellow' | 'primary';
  typedText: string;
  canvasJson?: string;
  linkedLessonId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CheckpointItemRecord {
  id: string;
  order: number;
  title: string;
  topics: string[];
  estimatedDays: number;
  outcome: string;
  status: 'locked' | 'unlocked' | 'in-progress' | 'completed';
  bestScore?: number;
}

export interface GoalRecord {
  id: string;
  goal: string;
  totalDays: number;
  syllabusText?: string;
  checkpoints: CheckpointItemRecord[];
  createdAt: number;
  updatedAt: number;
}

export interface CachedCheckpointTestRecord {
  key: string; // `${goalId}:${checkpointId}`
  goalId: string;
  checkpointId: string;
  questions: unknown[];
  currentIndex: number;
  answers: Array<number | null>;
  completed: boolean;
  score?: number;
  generatedAt: number;
}

export interface BadgeRecord {
  id: string;
  goalId?: string;
  checkpointId?: string;
  title: string;
  subtitle: string;
  icon: string;
  tone: 'secondary' | 'butter-yellow' | 'tertiary' | 'primary';
  unlocked: boolean;
  unlockedAt?: number;
  score?: number;
}

export interface StreakRecord {
  id: 'main';
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  totalLessonsCreated: number;
  totalTestsPassed: number;
  totalFocusMinutes: number;
  totalFocusSessions: number;
}

export interface SettingsRecord {
  id: 'main';
  preferredLanguage: string;
  preferredVoiceUri?: string;
  playbackSpeed: number;
  showCaptions: boolean;
}

interface LoomDB extends DBSchema {
  lessons: {
    key: string;
    value: LessonDraftOrFull;
    indexes: { 'by-updated': number };
  };
  notes: {
    key: string;
    value: NotebookRecord;
    indexes: { 'by-updated': number };
  };
  goals: {
    key: string;
    value: GoalRecord;
    indexes: { 'by-updated': number };
  };
  checkpointTests: {
    key: string;
    value: CachedCheckpointTestRecord;
  };
  badges: {
    key: string;
    value: BadgeRecord;
  };
  streaks: {
    key: 'main';
    value: StreakRecord;
  };
  settings: {
    key: 'main';
    value: SettingsRecord;
  };
}

const DB_NAME = 'loom-classroom-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LoomDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<LoomDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LoomDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('lessons')) {
          const store = db.createObjectStore('lessons', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('notes')) {
          const store = db.createObjectStore('notes', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('goals')) {
          const store = db.createObjectStore('goals', { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('checkpointTests')) {
          db.createObjectStore('checkpointTests', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('badges')) {
          db.createObjectStore('badges', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('streaks')) {
          db.createObjectStore('streaks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_STREAK: StreakRecord = {
  id: 'main',
  currentStreak: 0,
  longestStreak: 0,
  lastStudyDate: null,
  totalLessonsCreated: 0,
  totalTestsPassed: 0,
  totalFocusMinutes: 0,
  totalFocusSessions: 0,
};

export const DEFAULT_SETTINGS: SettingsRecord = {
  id: 'main',
  preferredLanguage: 'English',
  playbackSpeed: 1,
  showCaptions: true,
};

/* --- Lessons --- */
export async function listLessons(): Promise<LessonDraftOrFull[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('lessons', 'by-updated');
  return all.reverse();
}

export async function getLesson(id: string): Promise<LessonDraftOrFull | undefined> {
  const db = await getDb();
  return db.get('lessons', id);
}

export async function saveLesson(lesson: LessonDraftOrFull): Promise<void> {
  const db = await getDb();
  await db.put('lessons', lesson);
}

export async function deleteLesson(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('lessons', id);
}

/* --- Notes --- */
export async function listNotebooks(): Promise<NotebookRecord[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('notes', 'by-updated');
  return all.reverse();
}

export async function saveNotebook(note: NotebookRecord): Promise<void> {
  const db = await getDb();
  await db.put('notes', note);
}

export async function deleteNotebook(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('notes', id);
}

/* --- Goals & Cached Tests --- */
export async function listGoals(): Promise<GoalRecord[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('goals', 'by-updated');
  return all.reverse();
}

export async function saveGoal(goal: GoalRecord): Promise<void> {
  const db = await getDb();
  await db.put('goals', goal);
}

export async function getCachedTest(
  goalId: string,
  checkpointId: string,
): Promise<CachedCheckpointTestRecord | undefined> {
  const db = await getDb();
  return db.get('checkpointTests', `${goalId}:${checkpointId}`);
}

export async function saveCachedTest(record: CachedCheckpointTestRecord): Promise<void> {
  const db = await getDb();
  await db.put('checkpointTests', record);
}

export async function deleteCachedTest(goalId: string, checkpointId: string): Promise<void> {
  const db = await getDb();
  await db.delete('checkpointTests', `${goalId}:${checkpointId}`);
}

/* --- Badges --- */
export async function listBadges(): Promise<BadgeRecord[]> {
  const db = await getDb();
  return db.getAll('badges');
}

export async function saveBadge(badge: BadgeRecord): Promise<void> {
  const db = await getDb();
  await db.put('badges', badge);
}

/* --- Streaks & Settings --- */
export async function getStreak(): Promise<StreakRecord> {
  const db = await getDb();
  return (await db.get('streaks', 'main')) ?? DEFAULT_STREAK;
}

export async function recordStudyActivity(
  patch: Partial<
    Pick<
      StreakRecord,
      'totalLessonsCreated' | 'totalTestsPassed' | 'totalFocusMinutes' | 'totalFocusSessions'
    >
  > = {},
): Promise<StreakRecord> {
  const db = await getDb();
  const existing = (await db.get('streaks', 'main')) ?? { ...DEFAULT_STREAK };
  const today = new Date().toISOString().slice(0, 10);

  let currentStreak = existing.currentStreak;
  if (existing.lastStudyDate !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    currentStreak = existing.lastStudyDate === yesterday ? existing.currentStreak + 1 : 1;
  }

  const next: StreakRecord = {
    ...existing,
    currentStreak,
    longestStreak: Math.max(existing.longestStreak, currentStreak),
    lastStudyDate: today,
    totalLessonsCreated: existing.totalLessonsCreated + (patch.totalLessonsCreated ?? 0),
    totalTestsPassed: existing.totalTestsPassed + (patch.totalTestsPassed ?? 0),
    totalFocusMinutes: existing.totalFocusMinutes + (patch.totalFocusMinutes ?? 0),
    totalFocusSessions: existing.totalFocusSessions + (patch.totalFocusSessions ?? 0),
  };

  await db.put('streaks', next);
  return next;
}

export async function getSettings(): Promise<SettingsRecord> {
  const db = await getDb();
  return (await db.get('settings', 'main')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Omit<SettingsRecord, 'id'>>): Promise<SettingsRecord> {
  const db = await getDb();
  const existing = (await db.get('settings', 'main')) ?? { ...DEFAULT_SETTINGS };
  const next: SettingsRecord = { ...existing, ...patch, id: 'main' };
  await db.put('settings', next);
  return next;
}
