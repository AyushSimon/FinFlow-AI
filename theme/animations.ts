export const motion = {
  spring: {
    damping: 18,
    stiffness: 180,
    mass: 0.9,
  },
  snappySpring: {
    damping: 22,
    stiffness: 280,
    mass: 0.8,
  },
  duration: {
    instant: 120,
    fast: 180,
    normal: 280,
    slow: 450,
    counter: 650,
    ring: 750,
    splash: 1200,
  },
} as const;
