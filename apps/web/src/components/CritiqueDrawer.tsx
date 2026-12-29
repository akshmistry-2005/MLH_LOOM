import { AnimatePresence, motion } from 'framer-motion';
import type { CritiqueLogEntry } from '../lib/selfCheck';
import { ProfessorLoom } from './ProfessorLoom';

interface CritiqueDrawerProps {
  open: boolean;
  onClose: () => void;
  logs: CritiqueLogEntry[];
  checking: boolean;
  onRunCheck?: () => void;
  onDemoInjectAndCheck?: () => void;
}

export function CritiqueDrawer({
  open,
  onClose,
  logs,
  checking,
  onRunCheck,
  onDemoInjectAndCheck,
}: CritiqueDrawerProps) {
  const totalFixed = logs.reduce((sum, l) => sum + l.totalIssuesFixed, 0);
  const totalRemoved = logs.reduce((sum, l) => sum + l.removedElements.length, 0);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="How I checked this lesson"
        >
          {/* Soft paper-tinted backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/25 backdrop-blur-[1px]"
          />

          {/* Slide-over panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.2, 0.9, 0.3, 1] }}
            className="relative w-full max-w-md h-full bg-surface-container-lowest border-l-2 border-outline-variant shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-surface-container-low border-b-2 border-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-secondary" aria-hidden="true">
                  verified
                </span>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  How I Checked This
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              {/* Summary Card with Professor Loom */}
              <div className="rounded-xl bg-surface-container-low border-2 border-outline-variant p-4 flex items-center gap-4">
                <ProfessorLoom
                  pose={checking ? 'thinking' : totalFixed > 0 ? 'celebrating' : 'encouraging'}
                  size="sm"
                />
                <div className="flex flex-col gap-1">
                  <span className="font-headline text-headline-sm text-on-surface">
                    {checking
                      ? 'Checking chalkboard facts…'
                      : logs.length === 0
                        ? 'Not checked yet'
                        : totalFixed > 0
                          ? `Fixed ${totalFixed} ${totalFixed === 1 ? 'issue' : 'issues'}!`
                          : 'Every scene looks spotless!'}
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {totalRemoved > 0
                      ? `Removed ${totalRemoved} unsupported claim${totalRemoved === 1 ? '' : 's'} not grounded in the source text.`
                      : 'Each scene is checked for overlaps, clipping, order, and source-text faithfulness.'}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                {onRunCheck && (
                  <button
                    type="button"
                    disabled={checking}
                    onClick={onRunCheck}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-body text-label-md hover:opacity-95 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      fact_check
                    </span>
                    {checking ? 'Checking…' : 'Run Self-Check'}
                  </button>
                )}
                {onDemoInjectAndCheck && (
                  <button
                    type="button"
                    disabled={checking}
                    onClick={onDemoInjectAndCheck}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-butter-yellow text-on-butter-yellow border border-outline-variant font-body text-label-md hover:opacity-90 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      science
                    </span>
                    Test: Catch Unfaithful Claim
                  </button>
                )}
              </div>

              {/* Per-scene logs */}
              {logs.length === 0 ? (
                <div className="rounded-lg border-2 border-dashed border-outline-variant p-5 text-center font-body text-body-sm text-on-surface-variant">
                  Run the self-check loop to inspect every scene&apos;s layout and source-quote
                  verification report.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {logs.map((entry) => (
                    <article
                      key={`${entry.sceneId}-${entry.checkedAt}`}
                      className="rounded-lg bg-surface-container-lowest border-2 border-outline-variant p-4 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-headline text-headline-sm text-on-surface truncate">
                          Scene {entry.sceneIndex + 1}: {entry.sceneTitle}
                        </h3>
                        <span
                          className={
                            entry.totalIssuesFixed > 0
                              ? 'px-2.5 py-0.5 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm shrink-0'
                              : 'px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-body text-label-sm shrink-0'
                          }
                        >
                          {entry.totalIssuesFixed > 0
                            ? `Fixed ${entry.totalIssuesFixed}`
                            : 'Passed'}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 font-body text-label-sm text-on-surface-variant">
                        <span>
                          Iterations: <strong>{entry.iterations}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Visual check:{' '}
                          <strong>
                            {entry.visualCheckStatus === 'checked'
                              ? 'Gemma 4 Screenshot'
                              : 'Quote & Bounds Verified'}
                          </strong>
                        </span>
                      </div>

                      {entry.removedElements.length > 0 && (
                        <div className="rounded-md bg-error-container border border-error/40 p-2.5 flex flex-col gap-1">
                          <span className="font-body text-label-sm text-on-error-container">
                            Removed unsupported element(s):
                          </span>
                          {entry.removedElements.map((rem) => (
                            <p
                              key={rem.id}
                              className="font-body text-body-sm text-on-error-container"
                            >
                              • <strong>{rem.text}</strong> — {rem.reason}
                            </p>
                          ))}
                        </div>
                      )}

                      {entry.issuesFound.length > 0 && (
                        <ul className="flex flex-col gap-1.5 border-t border-outline-variant pt-2">
                          {entry.issuesFound.map((issue, idx) => (
                            <li
                              key={`${entry.sceneId}-i-${idx}`}
                              className="font-body text-body-sm text-on-surface flex items-start gap-2"
                            >
                              <span
                                className="material-symbols-outlined text-secondary text-body-md mt-0.5 shrink-0"
                                aria-hidden="true"
                              >
                                check_circle
                              </span>
                              <span>
                                <strong className="uppercase text-[11px] text-on-surface-variant mr-1">
                                  {issue.type}
                                </strong>
                                {issue.fix}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
