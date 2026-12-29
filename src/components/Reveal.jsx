import { motion, useReducedMotion } from 'framer-motion';

export default function Reveal({ children, className = '', as = 'div', delay = 0 }) {
  const Component = motion[as] || motion.div;
  const reducedMotion = useReducedMotion();

  return (
    <Component
      className={className}
      initial={reducedMotion ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={reducedMotion ? undefined : { once: true, amount: 0.16 }}
      transition={{
        duration: reducedMotion ? 0 : 0.62,
        delay: reducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </Component>
  );
}
