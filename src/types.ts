export type Question = {
  id: string;
  ticket: number;
  num: number;
  text: string;
  /** Относительный путь к картинке внутри public, например images/questions/2016001.jpg. */
  image: string;
  answers: string[];
  /** Индекс верного ответа (с нуля). */
  correct: number;
  explanation: string;
  topics: string[];
};

export type Theme = {
  slug: string;
  title: string;
  declaredCount: number;
  questions: string[];
};

export type RunKind = 'marathon' | 'exam' | 'ticket' | 'theme' | 'mistakes' | 'favorites';

export type AnswerRecord = {
  questionId: string;
  chosen: number;
  correct: boolean;
  spentMs: number;
};

export type RunSession = {
  key: string;
  kind: RunKind;
  title: string;
  subtitle: string;
  queue: string[];
  index: number;
  records: AnswerRecord[];
  startedAt: number;
  /** Накопленное активное время (без пауз). */
  elapsedMs: number;
  lastTickAt: number;
  limitSec?: number;
  round: number;
  baseQueueSize: number;
  meta?: {
    ticket?: number;
    theme?: string;
  };
  finished: boolean;
  finishedAt?: number;
};

export type SessionRules = {
  instantFeedback: boolean;
  maxMistakes?: number;
  limitSec?: number;
  allowSkip?: boolean;
};
