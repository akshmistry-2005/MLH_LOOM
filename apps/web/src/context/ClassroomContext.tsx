import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_STREAK,
  getSettings,
  getStreak,
  listBadges,
  listLessons,
  recordStudyActivity,
  saveLesson as dbSaveLesson,
  saveSettings as dbSaveSettings,
  type BadgeRecord,
  type LessonDraftOrFull,
  type SettingsRecord,
  type StreakRecord,
} from '../lib/db';

interface ClassroomContextValue {
  ready: boolean;
  lessons: LessonDraftOrFull[];
  badges: BadgeRecord[];
  streak: StreakRecord;
  settings: SettingsRecord;
  unlockedBadgeCount: number;
  refreshAll: () => Promise<void>;
  saveLessonRecord: (lesson: LessonDraftOrFull) => Promise<void>;
  updateSettings: (patch: Partial<Omit<SettingsRecord, 'id'>>) => Promise<void>;
  logActivity: (
    patch?: Partial<
      Pick<
        StreakRecord,
        'totalLessonsCreated' | 'totalTestsPassed' | 'totalFocusMinutes' | 'totalFocusSessions'
      >
    >,
  ) => Promise<void>;
}

const ClassroomContext = createContext<ClassroomContextValue | null>(null);

export function ClassroomProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lessons, setLessons] = useState<LessonDraftOrFull[]>([]);
  const [badges, setBadges] = useState<BadgeRecord[]>([]);
  const [streak, setStreak] = useState<StreakRecord>(DEFAULT_STREAK);
  const [settings, setSettings] = useState<SettingsRecord>(DEFAULT_SETTINGS);

  const refreshAll = useCallback(async () => {
    try {
      const [l, b, st, se] = await Promise.all([
        listLessons(),
        listBadges(),
        getStreak(),
        getSettings(),
      ]);
      setLessons(l);
      setBadges(b);
      setStreak(st);
      setSettings(se);
    } catch {
      // IndexedDB unavailable in restricted browser context — fall back silently
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const saveLessonRecord = useCallback(async (lesson: LessonDraftOrFull) => {
    await dbSaveLesson(lesson);
    setLessons((prev) => {
      const filtered = prev.filter((item) => item.id !== lesson.id);
      return [lesson, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  const updateSettings = useCallback(async (patch: Partial<Omit<SettingsRecord, 'id'>>) => {
    const next = await dbSaveSettings(patch);
    setSettings(next);
  }, []);

  const logActivity = useCallback(
    async (
      patch: Partial<
        Pick<
          StreakRecord,
          'totalLessonsCreated' | 'totalTestsPassed' | 'totalFocusMinutes' | 'totalFocusSessions'
        >
      > = {},
    ) => {
      const next = await recordStudyActivity(patch);
      setStreak(next);
    },
    [],
  );

  const unlockedBadgeCount = badges.filter((b) => b.unlocked).length;

  return (
    <ClassroomContext.Provider
      value={{
        ready,
        lessons,
        badges,
        streak,
        settings,
        unlockedBadgeCount,
        refreshAll,
        saveLessonRecord,
        updateSettings,
        logActivity,
      }}
    >
      {children}
    </ClassroomContext.Provider>
  );
}

export function useClassroom() {
  const ctx = useContext(ClassroomContext);
  if (!ctx) throw new Error('useClassroom must be used inside ClassroomProvider');
  return ctx;
}
