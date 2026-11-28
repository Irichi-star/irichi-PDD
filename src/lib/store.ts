import { useSyncExternalStore } from 'react';
import type { Question, RunKind, RunSession } from '../types';
import { evaluateAchievements, type Achievement } from './achievements';
import { dayKey } from './format';

const PROFILE_KEY = 'irichi-pdd.profile.v1';
const RUNS_KEY = 'irichi-pdd.runs.v1';

export type MistakeEntry = {
  wrong: number;
  right: number;
  lastAt: number;
  lastCorrect: boolean;
};

export type PracticeStat = {
  correct: number;
  total: number;
  attempts: number;
  lastAt: number;
};

export type TopicStat = { correct: number; total: number };

export type SessionSummary = {
  kind: RunKind;
  key: string;
  title: string;
  total: number;
  correct: number;
  durationMs: number;
  finishedAt: number;
};

export type Profile = {
  version: 1;
  xp: number;
  answered: number;
  correct: number;
  bestCombo: number;
  streakDays: number;
  lastDay: string | null;
  mistakes: Record<string, MistakeEntry>;
  favorites: string[];
  tickets: Record<string, PracticeStat>;
  themes: Record<string, PracticeStat>;
  topics: Record<string, TopicStat>;
  achievements: string[];
  sessions: SessionSummary[];
  counters: {
    marathonFinished: number;
    marathonPerfect: number;
    examsPassed: number;
    examsFailed: number;
    examPerfect: number;
  };
  marathon: {
    bestTimeMs: number | null;
    bestAccuracy: number | null;
    lastFinishedAt: number | null;
  };
  settings: { sound: boolean };
  createdAt: number;
  updatedAt: number;
};

export function createProfile(): Profile {
  const now = Date.now();
  return {
    version: 1,
    xp: 0,
    answered: 0,
    correct: 0,
    bestCombo: 0,
    streakDays: 0,
    lastDay: null,
    mistakes: {},
    favorites: [],
    tickets: {},
    themes: {},
    topics: {},
    achievements: [],
    sessions: [],
    counters: {
      marathonFinished: 0,
      marathonPerfect: 0,
      examsPassed: 0,
      examsFailed: 0,
      examPerfect: 0,
    },
    marathon: { bestTimeMs: null, bestAccuracy: null, lastFinishedAt: null },
    settings: { sound: true },
    createdAt: now,
    updatedAt: now,
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Приватный режим или переполнение — прогресс просто не сохранится.
  }
}

function loadProfile(): Profile {
  const base = createProfile();
  const stored = readJson<Partial<Profile> | null>(PROFILE_KEY, null);
  if (!stored || stored.version !== base.version) return base;
  return {
    ...base,
    ...stored,
    mistakes: stored.mistakes ?? {},
    favorites: stored.favorites ?? [],
    tickets: stored.tickets ?? {},
    themes: stored.themes ?? {},
    topics: stored.topics ?? {},
    achievements: stored.achievements ?? [],
    sessions: stored.sessions ?? [],
    counters: { ...base.counters, ...(stored.counters ?? {}) },
    marathon: { ...base.marathon, ...(stored.marathon ?? {}) },
    settings: { ...base.settings, ...(stored.settings ?? {}) },
  };
}

let current: Profile = loadProfile();
const listeners = new Set<() => void>();
const unlockListeners = new Set<(achievement: Achievement) => void>();

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProfile(): Profile {
  return current;
}

export function onAchievementUnlocked(listener: (achievement: Achievement) => void): () => void {
  unlockListeners.add(listener);
  return () => {
    unlockListeners.delete(listener);
  };
}

function notifyUnlocked(list: Achievement[]): void {
  for (const achievement of list) unlockListeners.forEach((listener) => listener(achievement));
}

function touchDay(profile: Profile): void {
  const today = dayKey();
  if (profile.lastDay === today) return;
  const yesterday = dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  profile.streakDays = profile.lastDay === yesterday ? profile.streakDays + 1 : 1;
  profile.lastDay = today;
}

/** Учитывает ответ: XP, серию, ошибки, статистику по темам и достижения. */
export function recordAnswer(question: Question, correct: boolean, combo: number): void {
  const unlocked = updateProfile((profile) => {
    profile.answered += 1;
    if (correct) profile.correct += 1;
    profile.xp += correct ? 10 + Math.min(combo, 12) * 2 : 2;
    profile.bestCombo = Math.max(profile.bestCombo, combo);

    const entry = profile.mistakes[question.id] ?? {
      wrong: 0,
      right: 0,
      lastAt: 0,
      lastCorrect: false,
    };
    if (correct) entry.right += 1;
    else entry.wrong += 1;
    entry.lastAt = Date.now();
    entry.lastCorrect = correct;
    profile.mistakes[question.id] = entry;

    for (const slug of question.topics) {
      const topic = profile.topics[slug] ?? { correct: 0, total: 0 };
      topic.total += 1;
      if (correct) topic.correct += 1;
      profile.topics[slug] = topic;
    }

    touchDay(profile);
    return evaluateAchievements(profile);
  });
  notifyUnlocked(unlocked);
}

export function toggleFavorite(questionId: string): void {
  const unlocked = updateProfile((profile) => {
    const index = profile.favorites.indexOf(questionId);
    if (index >= 0) profile.favorites.splice(index, 1);
    else profile.favorites.unshift(questionId);
    return evaluateAchievements(profile);
  });
  notifyUnlocked(unlocked);
}

export function setSound(enabled: boolean): void {
  updateProfile((profile) => {
    profile.settings.sound = enabled;
  });
}

export function clearAllProgress(): void {
  current = createProfile();
  writeJson(PROFILE_KEY, current);
  runsCache = {};
  writeJson(RUNS_KEY, runsCache);
  listeners.forEach((listener) => listener());
  runListeners.forEach((listener) => listener());
}

/* ------------------------------------------------------------------ */
/* Сессии прохождений (марафон, экзамен, билет, тема, ошибки)          */
/* ------------------------------------------------------------------ */

let runsCache: Record<string, RunSession> = readJson<Record<string, RunSession>>(RUNS_KEY, {});
const runListeners = new Set<() => void>();

export function subscribeRuns(listener: () => void): () => void {
  runListeners.add(listener);
  return () => {
    runListeners.delete(listener);
  };
}

export function getRuns(): Record<string, RunSession> {
  return runsCache;
}

export function useRuns(): Record<string, RunSession> {
  return useSyncExternalStore(subscribeRuns, getRuns, getRuns);
}

export function loadRun(key: string): RunSession | null {
  return runsCache[key] ?? null;
}

export function saveRun(session: RunSession): void {
  runsCache = { ...runsCache, [session.key]: session };
  writeJson(RUNS_KEY, runsCache);
  runListeners.forEach((listener) => listener());
}

export function clearRun(key: string): void {
  if (!(key in runsCache)) return;
  const next = { ...runsCache };
  delete next[key];
  runsCache = next;
  writeJson(RUNS_KEY, runsCache);
  runListeners.forEach((listener) => listener());
}

export function createSession(init: {
  key: string;
  kind: RunKind;
  title: string;
  subtitle: string;
  queue: string[];
  round?: number;
  limitSec?: number;
  baseQueueSize?: number;
  meta?: RunSession['meta'];
}): RunSession {
  const now = Date.now();
  return {
    key: init.key,
    kind: init.kind,
    title: init.title,
    subtitle: init.subtitle,
    queue: init.queue,
    index: 0,
    records: [],
    startedAt: now,
    elapsedMs: 0,
    lastTickAt: now,
    limitSec: init.limitSec,
    round: init.round ?? 1,
    baseQueueSize: init.baseQueueSize ?? init.queue.length,
    meta: init.meta,
    finished: false,
  };
}

export type RunResult = {
  total: number;
  correct: number;
  wrong: number;
  accuracy: number;
  durationMs: number;
  passed: boolean | null;
  perfect: boolean;
  wrongIds: string[];
  bonusXp: number;
};

function updatePracticeStat(
  map: Record<string, PracticeStat>,
  key: string,
  correct: number,
  total: number,
): void {
  const prev = map[key];
  const better =
    !prev || correct / Math.max(total, 1) >= prev.correct / Math.max(prev.total, 1);
  map[key] = {
    correct: better ? correct : prev.correct,
    total: better ? total : prev.total,
    attempts: (prev?.attempts ?? 0) + 1,
    lastAt: Date.now(),
  };
}

/** Итоги завершённой сессии + бонусный XP и достижения. Идемпотентна. */
export function completeRun(session: RunSession): RunResult {
  const total = session.records.length;
  const correct = session.records.filter((record) => record.correct).length;
  const wrong = total - correct;
  const wrongIds = session.records
    .filter((record) => !record.correct)
    .map((record) => record.questionId);
  const accuracy = total > 0 ? correct / total : 0;
  const perfect = total > 0 && wrong === 0;
  const examPassed = session.kind === 'exam' ? total >= 20 && correct >= 18 : null;
  const finishedAt = session.finishedAt ?? Date.now();

  let bonusXp = 0;
  if (total > 0) {
    if (session.kind === 'marathon') {
      bonusXp = session.round === 1 ? 200 + (perfect ? 300 : 0) : 100;
    } else if (session.kind === 'exam') {
      bonusXp = (examPassed ? 150 : 30) + (perfect ? 150 : 0);
    } else if (session.kind === 'ticket') {
      bonusXp = total >= 20 && perfect ? 100 : 30;
    } else if (session.kind === 'theme') {
      bonusXp = perfect ? 80 : 25;
    } else {
      bonusXp = 40;
    }
  }

  const unlocked = updateProfile((profile) => {
    const already = profile.sessions.some(
      (summary) => summary.key === session.key && summary.finishedAt === finishedAt,
    );
    if (already) return [];

    profile.xp += bonusXp;

    if (session.kind === 'marathon' && session.round === 1 && total > 0) {
      profile.counters.marathonFinished += 1;
      if (perfect) profile.counters.marathonPerfect += 1;
      const bestAccuracy = profile.marathon.bestAccuracy ?? 0;
      if (accuracy >= bestAccuracy) profile.marathon.bestAccuracy = accuracy;
      if (session.baseQueueSize >= 800 && total >= 800) {
        const bestTime = profile.marathon.bestTimeMs;
        if (bestTime === null || session.elapsedMs < bestTime) {
          profile.marathon.bestTimeMs = session.elapsedMs;
        }
      }
      profile.marathon.lastFinishedAt = finishedAt;
    }

    if (session.kind === 'exam' && total > 0) {
      if (examPassed) profile.counters.examsPassed += 1;
      else profile.counters.examsFailed += 1;
      if (perfect) profile.counters.examPerfect += 1;
    }

    if (session.kind === 'ticket' && session.meta?.ticket) {
      updatePracticeStat(profile.tickets, String(session.meta.ticket), correct, total);
    }

    if (session.kind === 'theme' && session.meta?.theme) {
      updatePracticeStat(profile.themes, session.meta.theme, correct, total);
    }

    profile.sessions.unshift({
      kind: session.kind,
      key: session.key,
      title: session.title,
      total,
      correct,
      durationMs: session.elapsedMs,
      finishedAt,
    });
    profile.sessions = profile.sessions.slice(0, 30);

    return evaluateAchievements(profile);
  });
  notifyUnlocked(unlocked);

  return {
    total,
    correct,
    wrong,
    accuracy,
    durationMs: session.elapsedMs,
    passed: examPassed,
    perfect,
    wrongIds,
    bonusXp,
  };
}

export function useProfile(): Profile {
  return useSyncExternalStore(subscribe, getProfile, getProfile);
}

export function updateProfile<T>(mutator: (profile: Profile) => T): T {
  const next = JSON.parse(JSON.stringify(current)) as Profile;
  const result = mutator(next);
  next.updatedAt = Date.now();
  current = next;
  writeJson(PROFILE_KEY, current);
  listeners.forEach((listener) => listener());
  return result;
}
