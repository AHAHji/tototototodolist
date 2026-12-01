import { useId } from 'react';
import { motion } from 'framer-motion';

export default function MyDayListLogo({
  size = 30,
  animated = false,
  wordmark = true,
  className = '',
}) {
  const gradientId = `myday-gradient-${useId().replace(/:/g, '')}`;
  const shineId = `myday-shine-${useId().replace(/:/g, '')}`;
  const pathInitial = animated ? { pathLength: 0, opacity: 0.65 } : false;

  return (
    <span className={`myday-logo ${className}`} aria-label={wordmark ? 'MyDayList' : undefined}>
      <svg
        className="myday-mark"
        width={size}
        height={size}
        viewBox="0 0 48 48"
        role={wordmark ? undefined : 'img'}
        aria-label={wordmark ? undefined : 'MyDayList sunrise checkmark'}
        aria-hidden={wordmark ? 'true' : undefined}
      >
        <defs>
          <linearGradient id={gradientId} x1="5" y1="3" x2="43" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F59E0B" />
            <stop offset="1" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={shineId} x1="24" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
            <stop stopColor="white" stopOpacity=".34" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#${gradientId})`} />
        <path d="M4 13.5A11.5 11.5 0 0 1 15.5 2h17A11.5 11.5 0 0 1 44 13.5v4H4v-4Z" fill={`url(#${shineId})`} />
        <motion.path
          d="M24 13v-2.5m-6 4.7-1.7-1.7m13.7 1.7 1.7-1.7"
          fill="none"
          stroke="white"
          strokeOpacity=".78"
          strokeWidth="1.25"
          strokeLinecap="round"
          initial={pathInitial}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: animated ? .3 : 0, ease: 'easeOut' }, opacity: { duration: .2 } }}
        />
        <motion.path
          d="M14.4 27.3a9.6 9.6 0 0 1 19.2 0"
          fill="none"
          stroke="white"
          strokeOpacity=".86"
          strokeWidth="1.7"
          strokeLinecap="round"
          initial={pathInitial}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: animated ? .62 : 0, ease: 'easeOut' }, opacity: { duration: .2 } }}
        />
        <path d="M11.5 29.1h25" fill="none" stroke="white" strokeOpacity=".42" strokeWidth="1.35" strokeLinecap="round" />
        <motion.path
          d="m17.2 27.2 5.1 5 9.5-10.1"
          fill="none"
          stroke="white"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={pathInitial}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ pathLength: { duration: animated ? .48 : 0, delay: animated ? .22 : 0, ease: 'easeOut' }, opacity: { duration: .2 } }}
        />
      </svg>
      {wordmark && <span className="myday-wordmark">MyDayList</span>}
    </span>
  );
}
