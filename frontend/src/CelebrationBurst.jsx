import { motion, useReducedMotion } from 'framer-motion';

const particles = Array.from({ length: 22 }, (_, index) => ({
  angle: (index / 22) * Math.PI * 2,
  distance: 45 + (index % 4) * 18,
  color: ['var(--amber)', 'var(--coral)', 'var(--success)', '#ffffff'][index % 4],
  size: 4 + (index % 3) * 2,
}));

export default function CelebrationBurst({ motionReduced = false }) {
  const reducedMotion = useReducedMotion() || motionReduced;
  return (
    <div className="celebration-burst" aria-hidden="true">
      {particles.map((particle, index) => (
        <motion.i
          key={index}
          style={{ backgroundColor: particle.color, width: particle.size, height: particle.size }}
          initial={{ opacity: 0, x: 0, y: 0, scale: .4, rotate: 0 }}
          animate={reducedMotion ? { opacity: 0 } : {
            opacity: [0, 1, 0],
            x: Math.cos(particle.angle) * particle.distance,
            y: Math.sin(particle.angle) * particle.distance,
            scale: [0.4, 1, .2],
            rotate: 180 + index * 12,
          }}
          transition={{ duration: .8, ease: 'easeOut', delay: (index % 5) * .015 }}
        />
      ))}
    </div>
  );
}
