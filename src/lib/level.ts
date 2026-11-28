export const LEVEL_TITLES = [
  'Новичок',
  'Ученик',
  'Знаток',
  'Водитель',
  'Опытный',
  'Профи',
  'Мастер',
  'Легенда',
];

export type LevelInfo = {
  level: number;
  title: string;
  inLevel: number;
  need: number;
  progress: number;
  total: number;
};

/** Уровень растёт по XP: 150, 300, 450 … за следующий уровень. */
export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  let need = 150;
  let rest = Math.max(0, Math.floor(xp));
  while (rest >= need) {
    rest -= need;
    level += 1;
    need = 150 * level;
  }
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return {
    level,
    title,
    inLevel: rest,
    need,
    progress: need > 0 ? rest / need : 0,
    total: Math.max(0, Math.floor(xp)),
  };
}
