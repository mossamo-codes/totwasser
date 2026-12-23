// Schwierigkeit: je schwerer, desto mehr Gegner und desto mehr halten sie aus
export const LEVELS = {
  leicht: { name: 'Leicht', many: 0.65, life: 0.7, info: 'Weniger Gegner, und sie halten weniger aus.' },
  mittel: { name: 'Mittel', many: 1, life: 1, info: 'So ist das Spiel gedacht.' },
  schwer: { name: 'Schwer', many: 1.5, life: 1.4, info: 'Deutlich mehr Gegner, und sie halten mehr aus.' },
};
export const level = S => LEVELS[S.level] ?? LEVELS.mittel;
