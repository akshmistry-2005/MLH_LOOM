import { splitNarrationSentences } from '@loom/shared';

const LANGUAGE_BCP47: Record<string, string> = {
  English: 'en-US',
  en: 'en-US',
  Gujarati: 'gu-IN',
  gu: 'gu-IN',
  Hindi: 'hi-IN',
  hi: 'hi-IN',
  Spanish: 'es-ES',
  es: 'es-ES',
  French: 'fr-FR',
  fr: 'fr-FR',
  Marathi: 'mr-IN',
  mr: 'mr-IN',
  Tamil: 'ta-IN',
  ta: 'ta-IN',
};

export function languageToBcp47(language: string): string {
  return LANGUAGE_BCP47[language] ?? 'en-US';
}

export function getAvailableVoices(language: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  const prefix = languageToBcp47(language).split('-')[0].toLowerCase();
  const matching = all.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  return matching.length > 0 ? matching : all;
}

export interface SpeakSceneOptions {
  text: string;
  language: string;
  rate: number;
  voiceUri?: string;
  onSentenceIndex: (sentenceIdx: number) => void;
  onEnd: () => void;
}

/**
 * Narrates a scene using SpeechSynthesis and advances step indices via
 * onboundary events, falling back cleanly to a word-count timer when
 * boundary events are unavailable (common on Windows/Linux non-native voices).
 */
export function speakSceneNarration(options: SpeakSceneOptions): () => void {
  const sentences = splitNarrationSentences(options.text);
  if (sentences.length === 0) {
    options.onEnd();
    return () => {};
  }

  // Compute cumulative char offsets so onboundary charIndex maps to sentence index
  const offsets: Array<{ start: number; end: number; idx: number }> = [];
  let cursor = 0;
  sentences.forEach((s, idx) => {
    const start = options.text.indexOf(s, cursor);
    const actualStart = start >= 0 ? start : cursor;
    const end = actualStart + s.length;
    offsets.push({ start: actualStart, end, idx });
    cursor = end;
  });

  // Always start on sentence 0
  options.onSentenceIndex(0);

  let cancelled = false;
  let sawBoundary = false;
  let lastIdx = 0;
  let fallbackTimer: number | null = null;
  let speechEnded = false;

  const scheduleFallbackTimers = () => {
    const wordsPerSec = 2.4 * Math.max(0.5, options.rate);
    const sentenceDurationsMs = sentences.map((s) => {
      const wc = s.split(/\s+/).filter(Boolean).length;
      return Math.max(2200, Math.round((wc / wordsPerSec) * 1000));
    });

    const stepFrom = (idx: number) => {
      if (cancelled || sawBoundary) return;
      if (idx >= sentences.length) {
        if (!speechEnded) options.onEnd();
        return;
      }
      if (idx !== lastIdx) {
        lastIdx = idx;
        options.onSentenceIndex(idx);
      }
      fallbackTimer = window.setTimeout(() => stepFrom(idx + 1), sentenceDurationsMs[idx]);
    };

    fallbackTimer = window.setTimeout(() => stepFrom(1), sentenceDurationsMs[0]);
  };

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    scheduleFallbackTimers();
    return () => {
      cancelled = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(options.text);
    const bcp = languageToBcp47(options.language);
    utterance.lang = bcp;
    utterance.rate = Math.max(0.75, Math.min(1.5, options.rate));

    const voices = window.speechSynthesis.getVoices();
    const chosen =
      (options.voiceUri ? voices.find((v) => v.voiceURI === options.voiceUri) : undefined) ??
      voices.find((v) => v.lang.toLowerCase() === bcp.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(bcp.split('-')[0].toLowerCase()));
    if (chosen) utterance.voice = chosen;

    utterance.onboundary = (event) => {
      if (cancelled) return;
      sawBoundary = true;
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      const match = offsets.find((o) => event.charIndex >= o.start && event.charIndex <= o.end);
      if (match && match.idx !== lastIdx) {
        lastIdx = match.idx;
        options.onSentenceIndex(match.idx);
      }
    };

    utterance.onend = () => {
      if (cancelled) return;
      speechEnded = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      options.onEnd();
    };

    utterance.onerror = () => {
      if (cancelled) return;
      // Gracefully keep timer fallback running if voice playback fails
      if (!sawBoundary && fallbackTimer === null) {
        scheduleFallbackTimers();
      }
    };

    window.speechSynthesis.speak(utterance);
    scheduleFallbackTimers();
  } catch {
    scheduleFallbackTimers();
  }

  return () => {
    cancelled = true;
    if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  };
}

export function stopNarration(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}
