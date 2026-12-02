import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { useRef } from 'react';
import { Settings } from 'lucide-react';
import MyDayListLogo from './MyDayListLogo.jsx';

function greetingForHour(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formattedDate() {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
}

function AnimatedCounter({ value, label, suffix = '', animationSpeed }) {
  const reducedMotion = useReducedMotion() || animationSpeed === 'reduced';
  return (
    <div className="hero-metric">
      <span className="metric-value-wrap">
        <motion.span
          key={value}
          className="metric-value"
          initial={reducedMotion ? false : { opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: .24, ease: 'easeOut' }}
        >
          {value}{suffix}
        </motion.span>
      </span>
      <span className="metric-label">{label}</span>
    </div>
  );
}

export default function HeroSection({
  total,
  completed,
  remaining,
  progress,
  connectionMode,
  animationSpeed,
  onOpenSettings,
}) {
  const connectionStatus = {
    bridge: {
      label: 'Synced with C++ Bridge (localhost:8080)',
      description: 'Tasks are saved by the local C++ bridge.',
      connected: true,
    },
    service: {
      label: 'Connected to task API service',
      description: 'Tasks are synced with the configured task API.',
      connected: true,
    },
    fallback: {
      label: 'Offline / Browser Fallback',
      description: 'Tasks are stored in this browser, not in the C++ backend.',
      connected: false,
    },
    offline: {
      label: 'C++ Bridge offline · changes not saved',
      description: 'Start the bridge at localhost:8080 to save task changes.',
      connected: false,
    },
    checking: {
      label: 'Connecting to C++ Bridge (localhost:8080)…',
      description: 'Checking the local C++ bridge connection.',
      connected: false,
    },
  }[connectionMode] || {
    label: 'Offline / Browser Fallback',
    description: 'Tasks are stored in this browser, not in the C++ backend.',
    connected: false,
  };
  const statusClass = connectionMode === 'fallback'
    ? 'is-fallback'
    : connectionMode === 'offline' ? 'is-offline' : '';
  const reducedMotion = useReducedMotion() || animationSpeed === 'reduced';
  const circumference = 2 * Math.PI * 37;
  const cardRef = useRef(null);
  const targetRotateX = useMotionValue(0);
  const targetRotateY = useMotionValue(0);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const targetSpotX = useMotionValue(0);
  const targetSpotY = useMotionValue(0);
  const targetSpotOpacity = useMotionValue(0);
  const motionConfig = { stiffness: 300, damping: 25, mass: .55 };
  const rotateX = useSpring(targetRotateX, motionConfig);
  const rotateY = useSpring(targetRotateY, motionConfig);
  const translateX = useSpring(targetX, motionConfig);
  const translateY = useSpring(targetY, motionConfig);
  const spotX = useSpring(targetSpotX, motionConfig);
  const spotY = useSpring(targetSpotY, motionConfig);
  const spotOpacity = useSpring(targetSpotOpacity, motionConfig);
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${spotX}px ${spotY}px, rgba(255,255,255,${spotOpacity}), transparent 76%)`;

  function trackPointer(event) {
    if (reducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const bounds = cardRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const x = Math.max(0, Math.min(bounds.width, event.clientX - bounds.left));
    const y = Math.max(0, Math.min(bounds.height, event.clientY - bounds.top));
    const horizontal = x / bounds.width - .5;
    const vertical = y / bounds.height - .5;
    targetRotateX.set(-vertical * 12);
    targetRotateY.set(horizontal * 12);
    targetX.set(horizontal * 16);
    targetY.set(vertical * 16);
    targetSpotX.set(x);
    targetSpotY.set(y);
    targetSpotOpacity.set(.15);
  }

  function resetPointer() {
    targetRotateX.set(0);
    targetRotateY.set(0);
    targetX.set(0);
    targetY.set(0);
    targetSpotX.set(0);
    targetSpotY.set(0);
    targetSpotOpacity.set(0);
  }

  return (
    <>
      <header className="site-header">
        <MyDayListLogo size={32} />
        <div className="header-controls">
          <motion.span
            className={`engine-pill ${statusClass} ${connectionStatus.connected ? 'is-online' : ''}`}
            role="status"
            title={connectionStatus.description}
            aria-label={connectionStatus.label}
            initial={reducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: .32, delay: .08 }}
          >
            <motion.span
              className="engine-pulse"
              animate={connectionStatus.connected && !reducedMotion ? { scale: [1, 1.36, 1], opacity: [.8, 1, .8] } : undefined}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span>{connectionStatus.label}</span>
          </motion.span>
          <span className="header-divider" aria-hidden="true" />
          <button
            type="button"
            className="header-settings"
            onClick={onOpenSettings}
            aria-label="Open settings"
          >
            <Settings size={17} strokeWidth={1.75} />
            <span>Settings</span>
            <kbd>S</kbd>
          </button>
        </div>
      </header>

      <section
        className="hero-section"
        aria-label="Today's overview"
        onMouseMove={trackPointer}
        onMouseLeave={resetPointer}
      >
        <div className="hero-backdrop" aria-hidden="true" />
        <div className="hero-content">
          <motion.div
            className="hero-copy"
            initial={reducedMotion ? false : 'hidden'}
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: .09, delayChildren: .05 } },
            }}
          >
            <motion.p
              className="hero-greeting"
              variants={{
                hidden: { opacity: 0, y: 10 },
                visible: { opacity: 1, y: 0, transition: { duration: .38 } },
              }}
            >
              <span className="greeting-spark">✳</span> {greetingForHour(new Date().getHours())}
            </motion.p>
            <motion.h1
              className="hero-title"
              variants={{
                hidden: { opacity: 0, y: 14 },
                visible: { opacity: 1, y: 0, transition: { duration: .48, ease: [.22, 1, .36, 1] } },
              }}
            >
              Design your day<br /><span>with clarity.</span>
            </motion.h1>
            <motion.p
              className="hero-date"
              variants={{
                hidden: { opacity: 0, y: 8 },
                visible: { opacity: 1, y: 0, transition: { duration: .36 } },
              }}
            >
              {formattedDate()}
            </motion.p>
          </motion.div>

          <motion.article
            ref={cardRef}
            className="momentum-card"
            initial={reducedMotion ? false : { opacity: 0, scale: .98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: .52, delay: .2, ease: [.22, 1, .36, 1] }}
            style={reducedMotion ? undefined : {
              transformPerspective: 900,
              rotateX,
              rotateY,
              x: translateX,
              y: translateY,
            }}
            aria-label={`${progress}% of tasks complete`}
          >
            <motion.span className="momentum-spotlight" style={{ background: spotlight }} aria-hidden="true" />
            <span className="momentum-card-glint" aria-hidden="true" />
            <div className="momentum-heading">
              <span>YOUR MOMENTUM</span>
              <span className="momentum-today">TODAY</span>
            </div>
            <div className="momentum-main">
              <div className="sun-ring">
                <svg viewBox="0 0 84 84" role="img" aria-label={`${progress}% complete`}>
                  <defs>
                    <linearGradient id="myday-progress-gradient" x1="5" y1="12" x2="76" y2="72" gradientUnits="userSpaceOnUse">
                      <stop stopColor="var(--amber)" />
                      <stop offset="1" stopColor="var(--coral)" />
                    </linearGradient>
                  </defs>
                  <circle className="sun-ring-track" cx="42" cy="42" r="37" />
                  <motion.circle
                    className="sun-ring-progress"
                    cx="42"
                    cy="42"
                    r="37"
                    transform="rotate(-90 42 42)"
                    strokeDasharray={circumference}
                    initial={false}
                    animate={{ strokeDashoffset: circumference * (1 - progress / 100) }}
                    transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 82, damping: 19 }}
                  />
                </svg>
                <div className="sun-ring-center">
                  <motion.span
                    key={progress}
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reducedMotion ? { duration: 0 } : { duration: .22, ease: 'easeOut' }}
                  >
                    {progress}<small>%</small>
                  </motion.span>
                  <span>complete</span>
                </div>
              </div>
              <div className="momentum-divider" />
              <div className="momentum-metrics">
                <AnimatedCounter value={completed} label="Completed" animationSpeed={animationSpeed} />
                <AnimatedCounter value={remaining} label="Remaining" animationSpeed={animationSpeed} />
                <AnimatedCounter value={total} label="On your list" animationSpeed={animationSpeed} />
              </div>
            </div>
            <div className="momentum-footer">
              <span className="momentum-progress-label">{progress === 100 ? 'A day well owned.' : 'One thoughtful step at a time.'}</span>
              <span className="momentum-mini-track"><motion.span animate={{ width: `${progress}%` }} transition={{ type: 'spring', stiffness: 100, damping: 20 }} /></span>
            </div>
          </motion.article>
        </div>
      </section>
    </>
  );
}
