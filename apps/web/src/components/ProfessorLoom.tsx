import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { ProfessorPose } from '@loom/shared';

interface ProfessorLoomProps {
  pose?: ProfessorPose;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
  speechBubble?: string;
  speechTone?: 'default' | 'info' | 'success' | 'warning' | 'error';
  onClick?: () => void;
  ariaLabel?: string;
}

const SIZE_MAP = {
  sm: 'w-24 h-28',
  md: 'w-36 h-44',
  lg: 'w-44 h-52',
};

const BUBBLE_TONE_MAP = {
  default: 'bg-surface-container-lowest border-primary text-on-surface',
  info: 'bg-tertiary-container border-tertiary text-on-tertiary-container',
  success: 'bg-secondary-container border-secondary text-on-secondary-container',
  warning: 'bg-butter-yellow border-outline-variant text-on-butter-yellow',
  error: 'bg-error-container border-error text-on-error-container',
};

const POSE_LABELS: Record<ProfessorPose, string> = {
  idle: 'Prof. Loom • Ready',
  thinking: 'Prof. Loom • Thinking…',
  writing: 'Prof. Loom • Writing',
  pointing: 'Prof. Loom • Explaining',
  celebrating: 'Prof. Loom • Bravo!',
  encouraging: 'Prof. Loom • You got this!',
  sleepy: 'Prof. Loom • Keeping watch',
  'kind-sad': 'Prof. Loom • Let us try again',
};

export function ProfessorLoom({
  pose = 'idle',
  size = 'md',
  className = '',
  label,
  speechBubble,
  speechTone = 'default',
  onClick,
  ariaLabel,
}: ProfessorLoomProps) {
  // Gentle periodic blink loop (skipped when sleepy)
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (pose === 'sleepy') {
      setIsBlinking(false);
      return;
    }
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 150);
    }, 3600);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout !== undefined) window.clearTimeout(blinkTimeout);
    };
  }, [pose]);

  const wrapperMotion =
    pose === 'celebrating'
      ? { y: [0, -7, 0], rotate: [0, -2, 2, 0] }
      : pose === 'sleepy'
        ? { rotate: [0, 3, 0] }
        : pose === 'kind-sad'
          ? { y: [0, 1.5, 0], rotate: [-2, -2, -2] }
          : { y: [0, -3.5, 0] };

  const wrapperTransition =
    pose === 'celebrating'
      ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut' as const }
      : pose === 'sleepy'
        ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const };

  const svgContent = (
    <motion.svg
      viewBox="0 0 140 175"
      className={`${SIZE_MAP[size]} overflow-visible ${className}`}
      role="img"
      aria-label={ariaLabel ?? POSE_LABELS[pose]}
      animate={wrapperMotion}
      transition={wrapperTransition}
    >
      {/* Left Hand + Wooden Ruler (tucked/idle/thinking/celebrating/encouraging) */}
      {(pose === 'idle' || pose === 'thinking' || pose === 'encouraging' || pose === 'kind-sad') && (
        <motion.g
          style={{ transformOrigin: '24px 128px' }}
          animate={
            pose === 'encouraging'
              ? { rotate: [-6, 4, -6] }
              : pose === 'idle'
                ? { rotate: [-3, 1, -3] }
                : { rotate: 0 }
          }
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect
            x="14"
            y="92"
            width="10"
            height="58"
            rx="3"
            fill="#D9BC94"
            stroke="#3A2714"
            strokeWidth="2"
            transform="rotate(-14 19 120)"
          />
          <line x1="16" y1="102" x2="21" y2="101" stroke="#3A2714" strokeWidth="1.5" />
          <line x1="17" y1="112" x2="22" y2="111" stroke="#3A2714" strokeWidth="1.5" />
          <line x1="18" y1="122" x2="23" y2="121" stroke="#3A2714" strokeWidth="1.5" />
        </motion.g>
      )}

      {/* Celebratory confetti dots */}
      {pose === 'celebrating' && (
        <g>
          <motion.circle
            cx="18"
            cy="34"
            r="4.5"
            fill="#F3E3B4"
            stroke="#3B2F0E"
            strokeWidth="1"
            animate={{ y: [0, -8, 0], opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 1.1, repeat: Infinity }}
          />
          <motion.circle
            cx="124"
            cy="30"
            r="4.5"
            fill="#D7EDE0"
            stroke="#426655"
            strokeWidth="1"
            animate={{ y: [0, -10, 0], opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 1.25, repeat: Infinity, delay: 0.15 }}
          />
          <motion.circle
            cx="108"
            cy="14"
            r="3.5"
            fill="#DBEAF7"
            stroke="#316387"
            strokeWidth="1"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 0.95, repeat: Infinity, delay: 0.25 }}
          />
          <motion.rect
            x="28"
            y="14"
            width="6"
            height="6"
            rx="1.5"
            fill="#316387"
            animate={{ rotate: [0, 90, 180], y: [0, -6, 0] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        </g>
      )}

      {/* Encouraging warm sparkle */}
      {pose === 'encouraging' && (
        <motion.path
          d="M116 28 L119 20 L122 28 L130 31 L122 34 L119 42 L116 34 L108 31 Z"
          fill="#F3E3B4"
          stroke="#3B2F0E"
          strokeWidth="1.2"
          animate={{ scale: [0.85, 1.12, 0.85] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          style={{ transformOrigin: '119px 31px' }}
        />
      )}

      {/* Breathing Tweed Coat Body */}
      <motion.g
        style={{ transformOrigin: '70px 165px' }}
        animate={{ scaleY: [1, 1.018, 1] }}
        transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M36 105 C36 86, 104 86, 104 105 L110 165 L30 165 Z"
          fill="#6E7B68"
          stroke="#143B3D"
          strokeWidth="2.5"
        />
        {/* Tweed Lapels & Cream Shirt */}
        <polygon
          points="70,92 56,125 84,125"
          fill="#FAF5EA"
          stroke="#143B3D"
          strokeWidth="2"
        />
        {/* Subtle tweed buttons */}
        <circle cx="70" cy="138" r="2.2" fill="#3A2714" />
        <circle cx="70" cy="151" r="2.2" fill="#3A2714" />
        {/* Bowtie */}
        <polygon
          points="70,98 60,93 60,103"
          fill="#316387"
          stroke="#143B3D"
          strokeWidth="1.5"
        />
        <polygon
          points="70,98 80,93 80,103"
          fill="#316387"
          stroke="#143B3D"
          strokeWidth="1.5"
        />
        <circle cx="70" cy="98" r="3" fill="#F3E3B4" stroke="#143B3D" strokeWidth="1.5" />
      </motion.g>

      {/* Pose-specific Arms */}
      {pose === 'idle' && (
        <g className="anim-wave">
          <path
            d="M102 106 C118 96, 126 78, 122 64"
            fill="none"
            stroke="#6E7B68"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M102 106 C118 96, 126 78, 122 64"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="122" cy="60" r="8" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
        </g>
      )}

      {pose === 'thinking' && (
        <g className="anim-chin">
          <path
            d="M98 112 C104 94, 90 86, 78 82"
            fill="none"
            stroke="#6E7B68"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M98 112 C104 94, 90 86, 78 82"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="75" cy="81" r="7" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
        </g>
      )}

      {pose === 'pointing' && (
        <motion.g
          style={{ transformOrigin: '38px 110px' }}
          animate={{ rotate: [0, -10, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M38 110 L14 92"
            stroke="#6E7B68"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M38 110 L14 92"
            stroke="#143B3D"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="0"
            y="64"
            width="8"
            height="44"
            rx="2"
            fill="#D9BC94"
            stroke="#3A2714"
            strokeWidth="1.8"
            transform="rotate(-35 12 88)"
          />
          <circle cx="13" cy="91" r="6.5" fill="#F5D5B8" stroke="#143B3D" strokeWidth="1.8" />
        </motion.g>
      )}

      {pose === 'writing' && (
        <motion.g
          style={{ transformOrigin: '40px 108px' }}
          animate={{ x: [0, -5, 3, -4, 0], y: [0, -2, 2, -1, 0] }}
          transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M38 112 L18 96"
            stroke="#6E7B68"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M38 112 L18 96"
            stroke="#143B3D"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Chalk piece */}
          <rect
            x="5"
            y="84"
            width="14"
            height="5.5"
            rx="2"
            fill="#FFFDF8"
            stroke="#143B3D"
            strokeWidth="1.5"
            transform="rotate(-32 12 87)"
          />
          <circle cx="17" cy="94" r="6.5" fill="#F5D5B8" stroke="#143B3D" strokeWidth="1.8" />
        </motion.g>
      )}

      {pose === 'celebrating' && (
        <g>
          <motion.g
            style={{ transformOrigin: '38px 108px' }}
            animate={{ rotate: [-6, 8, -6] }}
            transition={{ duration: 0.7, repeat: Infinity }}
          >
            <path
              d="M38 106 C20 90, 14 70, 20 56"
              fill="none"
              stroke="#6E7B68"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M38 106 C20 90, 14 70, 20 56"
              fill="none"
              stroke="#143B3D"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="20" cy="52" r="7.5" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: '102px 108px' }}
            animate={{ rotate: [6, -8, 6] }}
            transition={{ duration: 0.7, repeat: Infinity }}
          >
            <path
              d="M102 106 C120 90, 126 70, 120 56"
              fill="none"
              stroke="#6E7B68"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M102 106 C120 90, 126 70, 120 56"
              fill="none"
              stroke="#143B3D"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="120" cy="52" r="7.5" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
          </motion.g>
        </g>
      )}

      {pose === 'encouraging' && (
        <motion.g
          style={{ transformOrigin: '102px 106px' }}
          animate={{ rotate: [0, -8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <path
            d="M102 106 C116 98, 122 86, 118 76"
            fill="none"
            stroke="#6E7B68"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M102 106 C116 98, 122 86, 118 76"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="118" cy="72" r="7.5" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2" />
        </motion.g>
      )}

      {/* Head */}
      <circle cx="70" cy="58" r="28" fill="#F5D5B8" stroke="#143B3D" strokeWidth="2.5" />

      {/* Fluffy White Hair */}
      <path
        d="M40 52 C38 30, 56 22, 70 24 C84 22, 102 30, 100 52 C94 42, 84 40, 70 40 C56 40, 46 42, 40 52 Z"
        fill="#FFFDF8"
        stroke="#143B3D"
        strokeWidth="2.5"
      />
      <circle cx="42" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />
      <circle cx="98" cy="48" r="7" fill="#FFFDF8" stroke="#143B3D" strokeWidth="2" />

      {/* Kind-sad eyebrows */}
      {pose === 'kind-sad' && (
        <g>
          <line x1="52" y1="48" x2="64" y2="45" stroke="#3E5D5F" strokeWidth="2" strokeLinecap="round" />
          <line x1="76" y1="45" x2="88" y2="48" stroke="#3E5D5F" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Eyes */}
      {pose === 'sleepy' || isBlinking ? (
        <g>
          <path
            d="M53 58 Q59 62 65 58"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M75 58 Q81 62 87 58"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      ) : pose === 'celebrating' ? (
        <g>
          <path
            d="M54 58 Q59 52 64 58"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M76 58 Q81 52 86 58"
            fill="none"
            stroke="#143B3D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          <circle cx="59" cy="58" r="3" fill="#143B3D" />
          <circle cx="81" cy="58" r="3" fill="#143B3D" />
        </g>
      )}

      {/* Rimless Glasses */}
      <circle
        cx="59"
        cy="58"
        r="9"
        fill={pose === 'thinking' ? '#F3E3B4' : '#DBEAF7'}
        fillOpacity="0.35"
        stroke="#3E5D5F"
        strokeWidth="1.9"
        className={pose === 'thinking' ? 'anim-glasses' : ''}
      />
      <circle
        cx="81"
        cy="58"
        r="9"
        fill={pose === 'thinking' ? '#F3E3B4' : '#DBEAF7'}
        fillOpacity="0.35"
        stroke="#3E5D5F"
        strokeWidth="1.9"
        className={pose === 'thinking' ? 'anim-glasses' : ''}
      />
      <line x1="68" y1="58" x2="72" y2="58" stroke="#3E5D5F" strokeWidth="1.9" />

      {/* Rosy Cheeks & White Mustache */}
      <ellipse cx="49" cy="66" rx="4" ry="2.5" fill="#E8A598" opacity="0.6" />
      <ellipse cx="91" cy="66" rx="4" ry="2.5" fill="#E8A598" opacity="0.6" />
      <path
        d="M56 71 Q63 66 70 71 Q77 66 84 71 Q77 77 70 74 Q63 77 56 71 Z"
        fill="#FFFDF8"
        stroke="#143B3D"
        strokeWidth="1.8"
      />

      {/* Mouth */}
      {pose === 'kind-sad' ? (
        <path
          d="M64 81 Q70 77 76 81"
          fill="none"
          stroke="#143B3D"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : pose === 'celebrating' ? (
        <path
          d="M62 77 Q70 86 78 77 Z"
          fill="#FFFDF8"
          stroke="#143B3D"
          strokeWidth="1.8"
        />
      ) : (
        <path
          d="M64 78 Q70 82 76 78"
          fill="none"
          stroke="#143B3D"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}

      {/* Thinking dots */}
      {pose === 'thinking' && (
        <g>
          <circle cx="112" cy="36" r="3.5" fill="#F3E3B4" stroke="#143B3D" strokeWidth="1.5" />
          <circle cx="122" cy="24" r="5" fill="#F3E3B4" stroke="#143B3D" strokeWidth="1.5" />
          <rect
            x="96"
            y="4"
            width="38"
            height="18"
            rx="9"
            fill="#FFFDF8"
            stroke="#143B3D"
            strokeWidth="1.5"
          />
          <text
            x="115"
            y="16"
            textAnchor="middle"
            fontSize="12"
            fontWeight="bold"
            fill="#143B3D"
          >
            ...
          </text>
        </g>
      )}

      {/* Sleepy Zz */}
      {pose === 'sleepy' && (
        <motion.text
          x="108"
          y="30"
          fontFamily="Patrick Hand, sans-serif"
          fontSize="18"
          fill="#3E5D5F"
          animate={{ y: [30, 22, 30], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          zZ
        </motion.text>
      )}
    </motion.svg>
  );

  const inner = (
    <div className="flex flex-col items-center">
      {speechBubble && (
        <motion.div
          key={speechBubble}
          initial={{ opacity: 0, scale: 0.96, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className={`mb-2 px-3.5 py-2 rounded-lg border-2 shadow-sm font-chalk text-chalk-sm text-center max-w-[260px] ${BUBBLE_TONE_MAP[speechTone]}`}
        >
          {speechBubble}
        </motion.div>
      )}
      {svgContent}
      {label !== undefined && (
        <span className="font-body text-label-sm text-on-surface-variant mt-1">{label}</span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel ?? label ?? POSE_LABELS[pose]}
        className="group relative flex flex-col items-center rounded-lg focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
