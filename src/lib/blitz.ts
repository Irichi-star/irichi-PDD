import { questions, shuffle } from '../data';
import type { Question } from '../types';

/** Длительность заезда в «чистом» времени: часы идут, только пока утверждение на экране. */
export const BLITZ_SECONDS = 45;
/** Сколько ошибок выдерживает заезд. */
export const BLITZ_LIVES = 3;
/** Ответ быстрее этого порога приносит бонус к очкам. */
export const BLITZ_SPEED_MS = 2500;

const RECORD_KEY = 'irichi-pdd.blitz.v1';

export type BlitzStatement = {
  question: Question;
  /** Индекс варианта, который показан игроку как утверждение. */
  shown: number;
  /** Показанный вариант совпадает с верным ответом. */
  truthy: boolean;
};

/** Колода тасуется на месте: держим её в ref, чтобы не гонять 800 карточек через state. */
export type BlitzDeck = { cards: Question[]; at: number };

export type BlitzRecord = {
  bestScore: number;
  bestCombo: number;
  bestAnswered: number;
  runs: number;
};

export type BlitzTotals = {
  score: number;
  bestCombo: number;
  answered: number;
};

const EMPTY_RECORD: BlitzRecord = { bestScore: 0, bestCombo: 0, bestAnswered: 0, runs: 0 };

/** Все 800 вопросов в случайном порядке, без повторов до конца круга. */
export function createBlitzDeck(): BlitzDeck {
  return { cards: shuffle(questions), at: 0 };
}

/** Вопрос превращается в утверждение: верный ответ или дистрактор — ровно 50/50. */
export function makeStatement(question: Question): BlitzStatement {
  const others: number[] = [];
  for (let index = 0; index < question.answers.length; index += 1) {
    if (index !== question.correct) others.push(index);
  }
  const truthy = others.length === 0 || Math.random() < 0.5;
  const shown = truthy ? question.correct : others[Math.floor(Math.random() * others.length)];
  return { question, shown, truthy };
}

/** Достаёт следующее утверждение; когда колода кончилась — тасует её заново. */
export function drawStatement(deck: BlitzDeck): BlitzStatement {
  if (deck.at >= deck.cards.length) {
    deck.cards = shuffle(questions);
    deck.at = 0;
  }
  const question = deck.cards[deck.at];
  deck.at += 1;
  return makeStatement(question);
}

/** Множитель очков: ×1 … ×5, +1 за каждые три верных ответа подряд. */
export function comboMultiplier(combo: number): number {
  return Math.min(5, 1 + Math.floor(Math.max(0, combo) / 3));
}

/** Очки за верный ответ: база с множителем плюс бонус за скорость. */
export function scoreFor(combo: number, spentMs: number): number {
  const base = 10 * comboMultiplier(combo);
  return spentMs <= BLITZ_SPEED_MS ? base + 5 : base;
}

export function loadBlitzRecord(): BlitzRecord {
  try {
    const raw = window.localStorage.getItem(RECORD_KEY);
    if (!raw) return EMPTY_RECORD;
    const stored = JSON.parse(raw) as Partial<BlitzRecord>;
    return { ...EMPTY_RECORD, ...stored };
  } catch {
    return EMPTY_RECORD;
  }
}

/** Сохраняет итог заезда и сообщает, побит ли прежний рекорд. */
export function saveBlitzRecord(totals: BlitzTotals): { record: BlitzRecord; newBest: boolean } {
  const previous = loadBlitzRecord();
  const record: BlitzRecord = {
    bestScore: Math.max(previous.bestScore, totals.score),
    bestCombo: Math.max(previous.bestCombo, totals.bestCombo),
    bestAnswered: Math.max(previous.bestAnswered, totals.answered),
    runs: previous.runs + 1,
  };
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Приватный режим или переполнение — рекорд просто не сохранится.
  }
  return { record, newBest: totals.score > previous.bestScore };
}
