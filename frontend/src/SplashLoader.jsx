import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import MyDayListLogo from './MyDayListLogo.jsx';

export default function SplashLoader({ onComplete, animationSpeed }) {
  const reducedMotion = useReducedMotion() || animationSpeed === 'reduced';

  useEffect(() => {
    const timer = window.setTimeout(onComplete, reducedMotion ? 500 : 700);
    return () => window.clearTimeout(timer);
  }, [onComplete, reducedMotion]);

  return (
    <motion.div
      className="splash-loader"
      role="status"
      aria-label="Starting MyDayList"
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03, filter: 'blur(8px)' }}
      transition={{ duration: reducedMotion ? .08 : .25, ease: 'easeOut' }}
    >
      <div className="splash-content">
        <motion.div
          className="splash-logo"
          initial={reducedMotion ? false : { scale: .94, y: 5 }}
          animate={{ scale: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}
        >
          <MyDayListLogo size={72} animated={!reducedMotion} wordmark={false} />
        </motion.div>
        <motion.span
          className="splash-wordmark"
          initial={reducedMotion ? false : 'hidden'}
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: .025, delayChildren: .24 } },
          }}
          aria-label="MyDayList"
        >
          {'MyDayList'.split('').map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              className="splash-letter"
              aria-hidden="true"
              variants={{
                hidden: { opacity: 0, y: 10 },
                visible: { opacity: 1, y: 0, transition: { duration: .18, ease: 'easeOut' } },
              }}
            >
              {letter}
            </motion.span>
          ))}
        </motion.span>
        <motion.span
          className="splash-tagline"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: .68 }}
          transition={reducedMotion ? { duration: 0 } : { duration: .35, delay: .48 }}
        >
          OWN YOUR DAY
        </motion.span>
        <span className="splash-progress" aria-hidden="true">
          <motion.span
            className="splash-progress-shimmer"
            initial={reducedMotion ? false : { scaleX: 0, originX: 0 }}
            animate={{ scaleX: 1 }}
            transition={reducedMotion ? { duration: 0 } : { duration: .56, delay: .08, ease: [0.22, 1, 0.36, 1] }}
          />
        </span>
      </div>
    </motion.div>
  );
}
