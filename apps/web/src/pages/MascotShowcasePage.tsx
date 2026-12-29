import { Link } from 'react-router-dom';
import type { ProfessorPose } from '@loom/shared';
import { ClassroomHeader } from '../components/ClassroomHeader';
import { ProfessorLoom } from '../components/ProfessorLoom';

const POSES: Array<{ pose: ProfessorPose; title: string; usedOn: string }> = [
  { pose: 'idle', title: 'Idle Wave', usedOn: 'Home Entrance' },
  { pose: 'thinking', title: 'Thinking', usedOn: 'Lesson Generation & Critique' },
  { pose: 'writing', title: 'Writing', usedOn: 'Chalk Write-on Steps' },
  { pose: 'pointing', title: 'Pointing', usedOn: 'Lesson Stage Explanations' },
  { pose: 'celebrating', title: 'Celebrating', usedOn: 'Quiz Pass (≥80%) & Badges' },
  { pose: 'encouraging', title: 'Encouraging', usedOn: 'Hints & Empty States' },
  { pose: 'sleepy', title: 'Sleepy Watch', usedOn: 'Focus Mode Wall Clock' },
  { pose: 'kind-sad', title: 'Kind-Sad', usedOn: 'Errors & Retry Screens' },
];

export function MascotShowcasePage() {
  return (
    <div className="min-h-screen flex flex-col paper-dots">
      <ClassroomHeader activeNav="board" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm mb-2">
              Phase 3 Mascot Check
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Professor Loom — All 8 Animated Poses
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Layered inline SVG matching Stitch design tokens with breathing, periodic blink loop,
              ruler tap, and <code className="font-mono text-sm">prefers-reduced-motion</code>{' '}
              support.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-md">Back Home</span>
          </Link>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {POSES.map((item) => (
            <div
              key={item.pose}
              className="rounded-xl bg-surface-container-lowest border-2 border-outline-variant p-5 shadow-sm flex flex-col items-center text-center gap-2"
            >
              <ProfessorLoom pose={item.pose} size="md" />
              <h2 className="font-headline text-headline-sm text-on-surface">{item.title}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-body text-label-sm">
                {item.pose}
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">{item.usedOn}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
