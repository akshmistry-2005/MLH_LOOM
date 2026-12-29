import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GemmaFunctionCall, Scene } from '@loom/shared';
import { askTutorGemma } from '../lib/tutorClient';
import { ProfessorLoom } from './ProfessorLoom';

interface ChatMessage {
  id: string;
  role: 'student' | 'tutor';
  text: string;
  actions?: string[];
}

interface TutorDrawerProps {
  open: boolean;
  onClose: () => void;
  lessonTitle: string;
  language: string;
  scenes: Scene[];
  activeSceneId: string;
  onExecuteTool: (call: GemmaFunctionCall) => string | void;
}

const SUGGESTIONS = [
  'Highlight the main concept on the board',
  'Replay the timeline scene',
  'Shift the curve higher on the graph',
  'Quiz me on this scene',
];

export function TutorDrawer({
  open,
  onClose,
  lessonTitle,
  language,
  scenes,
  activeSceneId,
  onExecuteTool,
}: TutorDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'tutor',
      text: 'Hello! Ask me to explain a step, replay a scene, highlight elements, shift a graph curve, or pop a fresh quiz question!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendQuestion(raw: string) {
    const question = raw.trim();
    if (!question || loading) return;

    setInput('');
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'student', text: question },
    ]);
    setLoading(true);

    try {
      const reply = await askTutorGemma({
        question,
        lessonTitle,
        language,
        scenes,
        activeSceneId,
      });

      const actionLabels: string[] = [];
      for (const call of reply.functionCalls) {
        const label = onExecuteTool(call);
        if (label) actionLabels.push(label);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `t_${Date.now()}`,
          role: 'tutor',
          text: reply.replyText,
          actions: actionLabels,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'tutor',
          text:
            err instanceof Error
              ? err.message
              : 'My chalk slipped — try asking again in a moment!',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Professor Loom Tutor"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/25 backdrop-blur-[1px]"
          />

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
                <ProfessorLoom pose={loading ? 'thinking' : 'encouraging'} size="sm" className="!w-12 !h-12" />
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Tutor Chat
                  </h2>
                  <p className="font-body text-label-sm text-on-surface-variant">
                    Controls the live chalkboard
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tutor chat"
                className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-body-lg">close</span>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.role === 'student'
                      ? 'self-end max-w-[85%] rounded-xl rounded-br-sm bg-primary text-on-primary px-4 py-2.5 font-body text-body-sm shadow-sm'
                      : 'self-start max-w-[90%] rounded-xl rounded-bl-sm bg-surface-container-low text-on-surface border border-outline-variant px-4 py-2.5 font-body text-body-sm shadow-sm flex flex-col gap-2'
                  }
                >
                  <p>{m.text}</p>
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.actions.map((a, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-butter-yellow text-on-butter-yellow font-body text-label-sm"
                        >
                          <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                            bolt
                          </span>
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="self-start rounded-xl bg-tertiary-container text-on-tertiary-container px-4 py-2 font-chalk text-chalk-sm">
                  Professor Loom is thinking…
                </div>
              )}
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-5 pt-2 pb-1 flex flex-wrap gap-1.5 border-t border-outline-variant bg-surface-container-lowest">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendQuestion(s)}
                  className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface border border-outline-variant font-body text-label-sm hover:bg-butter-yellow transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuestion(input);
              }}
              className="p-4 bg-surface-container-low border-t border-outline-variant flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Professor Loom anything…"
                className="flex-1 rounded-full bg-surface-container-lowest border-2 border-outline-variant px-4 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message to tutor"
                className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-body-lg">send</span>
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
