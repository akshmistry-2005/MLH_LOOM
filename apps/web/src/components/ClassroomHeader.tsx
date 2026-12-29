import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useClassroom } from '../context/ClassroomContext';

export type ClassroomNavKey = 'board' | 'notebook' | 'goals' | 'trophies' | 'focus';

interface ClassroomHeaderProps {
  activeNav: ClassroomNavKey;
  rightSlot?: ReactNode;
}

const NAV_ITEMS: Array<{ key: ClassroomNavKey; label: string; icon: string; to: string }> = [
  { key: 'board', label: 'Board', icon: 'co_present', to: '/lesson' },
  { key: 'notebook', label: 'Notebook', icon: 'menu_book', to: '/notebook' },
  { key: 'goals', label: 'Goal Calendar', icon: 'calendar_month', to: '/goals' },
  { key: 'trophies', label: 'Trophy Shelf', icon: 'emoji_events', to: '/trophies' },
  { key: 'focus', label: 'Focus Clock', icon: 'schedule', to: '/focus' },
];

export function ClassroomHeader({ activeNav, rightSlot }: ClassroomHeaderProps) {
  const { streak, badges, unlockedBadgeCount } = useClassroom();
  const totalBadges = badges.length > 0 ? badges.length : 8;

  return (
    <header className="sticky top-0 z-30 bg-surface-container-lowest border-b-2 border-outline-variant shadow-sm">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-state-change">
            <span className="material-symbols-outlined">school</span>
          </div>
          <span
            className="font-headline text-headline-md text-on-surface"
            data-design-text-token="headline-md"
          >
            LOOM
          </span>
        </Link>

        <nav
          aria-label="Classroom Objects"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === activeNav;
            return (
              <Link
                key={item.key}
                to={item.to}
                className={
                  isActive
                    ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary shadow-sm transition-transform duration-state-change active:scale-95 whitespace-nowrap'
                    : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-low text-on-surface hover:bg-secondary-container hover:text-on-secondary-container transition-colors duration-state-change active:scale-95 whitespace-nowrap'
                }
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-body text-label-md" data-design-text-token="label-md">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {rightSlot ?? (
            <>
              <span
                data-component-id="badge-numeric"
                data-component-type="badge"
                data-component-variant="numeric"
                role="status"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant shadow-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  local_fire_department
                </span>
                <span
                  className="font-body text-label-sm tabular-nums"
                  data-design-text-token="label-sm"
                >
                  {streak.currentStreak}d Streak
                </span>
              </span>
              <Link
                to="/trophies"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant shadow-sm hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  military_tech
                </span>
                <span
                  className="font-body text-label-sm tabular-nums"
                  data-design-text-token="label-sm"
                >
                  {unlockedBadgeCount}/{totalBadges} Badges
                </span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
