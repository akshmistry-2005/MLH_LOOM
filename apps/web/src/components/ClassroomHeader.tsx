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
      <div className="max-w-7xl mx-auto px-gutter-sm sm:px-gutter-md md:px-gutter-lg py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <Link
          to="/"
          aria-label="LOOM Home"
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-primary text-on-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-state-change">
            <span className="material-symbols-outlined" aria-hidden="true">
              school
            </span>
          </div>
          <span
            className="font-headline text-headline-sm sm:text-headline-md text-on-surface"
            data-design-text-token="headline-md"
          >
            LOOM
          </span>
        </Link>

        {/* Right badges / actions sit beside logo on narrow viewports so nav gets its own clean wrapped row */}
        <div className="flex items-center gap-2 order-2 lg:order-3">
          {rightSlot ?? (
            <>
              <span
                data-component-id="badge-numeric"
                data-component-type="badge"
                data-component-variant="numeric"
                role="status"
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant shadow-sm"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  local_fire_department
                </span>
                <span
                  className="font-body text-label-sm tabular-nums whitespace-nowrap"
                  data-design-text-token="label-sm"
                >
                  {streak.currentStreak}d Streak
                </span>
              </span>
              <Link
                to="/trophies"
                aria-label={`${unlockedBadgeCount} of ${totalBadges} badges unlocked`}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant shadow-sm hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  military_tech
                </span>
                <span
                  className="font-body text-label-sm tabular-nums whitespace-nowrap"
                  data-design-text-token="label-sm"
                >
                  {unlockedBadgeCount}/{totalBadges} Badges
                </span>
              </Link>
            </>
          )}
        </div>

        <nav
          aria-label="Classroom Objects"
          className="order-3 lg:order-2 w-full lg:w-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-0.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === activeNav;
            return (
              <Link
                key={item.key}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-primary text-on-primary shadow-sm transition-transform duration-state-change active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'
                    : 'inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-surface-container-low text-on-surface hover:bg-secondary-container hover:text-on-secondary-container transition-colors duration-state-change active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
                }
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-body text-label-sm sm:text-label-md" data-design-text-token="label-md">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
