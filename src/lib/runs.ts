import { marathonQueue, pickRandom } from '../data';
import type { RunSession } from '../types';
import { createSession } from './store';

const SESSION_SIZE = 20;

export function ticketSession(ticket: number, ids: string[]): RunSession {
  return createSession({
    key: `ticket:${ticket}`,
    kind: 'ticket',
    title: `Билет ${ticket}`,
    subtitle: `${ids.length} вопросов · мгновенная проверка и пояснения`,
    queue: ids,
    meta: { ticket },
  });
}

export function themeSession(slug: string, title: string, pool: string[]): RunSession {
  const queue = pickRandom(pool, Math.min(SESSION_SIZE, pool.length));
  return createSession({
    key: `theme:${slug}`,
    kind: 'theme',
    title,
    subtitle: `${queue.length} случайных вопросов темы`,
    queue,
    meta: { theme: slug },
  });
}

export function marathonSession(
  queue: string[] = marathonQueue,
  round = 1,
  baseQueueSize = marathonQueue.length,
): RunSession {
  return createSession({
    key: 'marathon',
    kind: 'marathon',
    title: round > 1 ? 'Марафон · круг ошибок' : 'Марафон 800',
    subtitle:
      round > 1
        ? `Повторяем ${queue.length} вопросов, где были ошибки`
        : 'Все 800 вопросов подряд · без лимита времени',
    queue,
    round,
    baseQueueSize,
  });
}

export function examSession(): RunSession {
  return createSession({
    key: 'exam',
    kind: 'exam',
    title: 'Экзамен',
    subtitle: '20 случайных вопросов · 20 минут · проверка в конце',
    queue: pickRandom(marathonQueue, SESSION_SIZE),
    limitSec: 20 * 60,
  });
}

export function mistakesSession(ids: string[]): RunSession {
  return createSession({
    key: 'mistakes',
    kind: 'mistakes',
    title: 'Работа над ошибками',
    subtitle: `${ids.length} вопросов, где вы ошиблись`,
    queue: ids,
  });
}

export function favoritesSession(ids: string[]): RunSession {
  return createSession({
    key: 'favorites',
    kind: 'favorites',
    title: 'Избранное',
    subtitle: `${ids.length} отмеченных вопросов`,
    queue: ids,
  });
}

export function wrongIdsOf(session: RunSession): string[] {
  return session.records.filter((record) => !record.correct).map((record) => record.questionId);
}

/** Круг ошибок марафона или новый полный заезд. */
export function nextMarathonSession(base: RunSession, onlyWrong: boolean): RunSession {
  if (onlyWrong) {
    return marathonSession(wrongIdsOf(base), base.round + 1, base.baseQueueSize || marathonQueue.length);
  }
  return marathonSession(marathonQueue, 1, marathonQueue.length);
}
