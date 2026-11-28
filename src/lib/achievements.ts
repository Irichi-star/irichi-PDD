import type { Profile } from './store';

export type Achievement = {
  id: string;
  title: string;
  description: string;
  icon: string;
  check: (profile: Profile) => boolean;
};

export function mistakeIds(profile: Profile): string[] {
  return Object.entries(profile.mistakes)
    .filter(([, entry]) => !entry.lastCorrect)
    .map(([id]) => id);
}

export function perfectTicketCount(profile: Profile): number {
  return Object.values(profile.tickets).filter((stat) => stat.total >= 20 && stat.correct === stat.total).length;
}

export function perfectThemeCount(profile: Profile): number {
  return Object.values(profile.themes).filter((stat) => stat.total > 0 && stat.correct === stat.total).length;
}

export const achievements: Achievement[] = [
  {
    id: 'first-steps',
    title: 'Первый выезд',
    description: 'Ответить на 10 вопросов',
    icon: '🚦',
    check: (profile) => profile.answered >= 10,
  },
  {
    id: 'hundred',
    title: 'Сотня',
    description: 'Ответить на 100 вопросов',
    icon: '💯',
    check: (profile) => profile.answered >= 100,
  },
  {
    id: 'five-hundred',
    title: 'Полтысячи',
    description: 'Ответить на 500 вопросов',
    icon: '🏁',
    check: (profile) => profile.answered >= 500,
  },
  {
    id: 'thousand',
    title: 'Тысячник',
    description: 'Ответить на 1000 вопросов',
    icon: '👑',
    check: (profile) => profile.answered >= 1000,
  },
  {
    id: 'combo-10',
    title: 'В потоке',
    description: 'Серия из 10 верных ответов',
    icon: '🔥',
    check: (profile) => profile.bestCombo >= 10,
  },
  {
    id: 'combo-25',
    title: 'На автопилоте',
    description: 'Серия из 25 верных ответов',
    icon: '⚡',
    check: (profile) => profile.bestCombo >= 25,
  },
  {
    id: 'combo-50',
    title: 'Шторм',
    description: 'Серия из 50 верных ответов',
    icon: '🌪️',
    check: (profile) => profile.bestCombo >= 50,
  },
  {
    id: 'marathon',
    title: 'Марафонец',
    description: 'Пройти марафон из 800 вопросов',
    icon: '🏆',
    check: (profile) => profile.counters.marathonFinished >= 1,
  },
  {
    id: 'marathon-perfect',
    title: 'Чистый заезд',
    description: 'Пройти марафон без единой ошибки',
    icon: '💎',
    check: (profile) => profile.counters.marathonPerfect >= 1,
  },
  {
    id: 'marathon-3',
    title: 'Выносливый',
    description: 'Пройти марафон 3 раза',
    icon: '🚀',
    check: (profile) => profile.counters.marathonFinished >= 3,
  },
  {
    id: 'exam-pass',
    title: 'Экзамен сдан',
    description: 'Сдать экзамен как в ГАИ',
    icon: '🎓',
    check: (profile) => profile.counters.examsPassed >= 1,
  },
  {
    id: 'exam-perfect',
    title: 'Идеальный экзамен',
    description: '20 из 20 на экзамене',
    icon: '🥇',
    check: (profile) => profile.counters.examPerfect >= 1,
  },
  {
    id: 'perfect-ticket',
    title: 'Билет на отлично',
    description: 'Пройти билет без ошибок',
    icon: '📗',
    check: (profile) => perfectTicketCount(profile) >= 1,
  },
  {
    id: 'five-tickets',
    title: 'Коллекционер билетов',
    description: 'Пройти без ошибок 5 билетов',
    icon: '📚',
    check: (profile) => perfectTicketCount(profile) >= 5,
  },
  {
    id: 'themes-5',
    title: 'Тематик',
    description: 'Пройти без ошибок 5 тем',
    icon: '🧭',
    check: (profile) => perfectThemeCount(profile) >= 5,
  },
  {
    id: 'accuracy',
    title: 'Снайпер',
    description: 'Точность 90% при 200+ ответах',
    icon: '🎯',
    check: (profile) => profile.answered >= 200 && profile.correct / profile.answered >= 0.9,
  },
  {
    id: 'streak-3',
    title: 'Три дня за рулём',
    description: 'Заниматься 3 дня подряд',
    icon: '📅',
    check: (profile) => profile.streakDays >= 3,
  },
  {
    id: 'streak-7',
    title: 'Неделя без прогулов',
    description: 'Заниматься 7 дней подряд',
    icon: '🗓️',
    check: (profile) => profile.streakDays >= 7,
  },
  {
    id: 'favorites-10',
    title: 'В закладки',
    description: 'Добавить 10 вопросов в избранное',
    icon: '⭐',
    check: (profile) => profile.favorites.length >= 10,
  },
  {
    id: 'mistakes-clear',
    title: 'Работа над ошибками',
    description: 'Закрыть все ошибки после 50 ответов',
    icon: '🧹',
    check: (profile) => profile.answered >= 50 && mistakeIds(profile).length === 0,
  },
];

/** Добавляет новые достижения в профиль и возвращает их список. */
export function evaluateAchievements(profile: Profile): Achievement[] {
  const unlocked: Achievement[] = [];
  for (const achievement of achievements) {
    if (profile.achievements.includes(achievement.id)) continue;
    if (achievement.check(profile)) {
      profile.achievements.push(achievement.id);
      unlocked.push(achievement);
    }
  }
  return unlocked;
}
