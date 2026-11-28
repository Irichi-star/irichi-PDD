import questionsJson from './questions.json';
import themesJson from './themes.json';
import metaJson from './meta.json';
import type { Question, Theme } from '../types';

export type Meta = {
  source: string;
  sourceNote: string;
  category: string;
  tickets: number;
  questions: number;
  questionsWithImage: number;
  themes: number;
  scrapedAt: string;
};

/** Все 800 вопросов, отсортированные по билету и номеру. */
export const questions = questionsJson as Question[];

export const meta = metaJson as Meta;

export const questionsById = new Map<string, Question>(questions.map((question) => [question.id, question]));

export const themes = themesJson as Theme[];

export const themeBySlug = new Map<string, Theme>(themes.map((theme) => [theme.slug, theme]));

export const questionsByTicket = new Map<number, Question[]>();
for (const question of questions) {
  const list = questionsByTicket.get(question.ticket) ?? [];
  list.push(question);
  questionsByTicket.set(question.ticket, list);
}

export const ticketNumbers = [...questionsByTicket.keys()].sort((a, b) => a - b);

/** Все билеты в «марафонном» порядке: билет 1 вопрос 1 … билет 40 вопрос 20. */
export const marathonQueue = questions.map((question) => question.id);

export function imageUrl(question: Question): string | null {
  if (!question.image) return null;
  return `${import.meta.env.BASE_URL}${question.image}`;
}

export function themeTitle(slug: string): string {
  return themeBySlug.get(slug)?.title ?? slug;
}

export function ticketQuestions(ticket: number): Question[] {
  return questionsByTicket.get(ticket) ?? [];
}

export function questionNumberLabel(question: Question): string {
  return `Билет ${question.ticket} · Вопрос ${question.num}`;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandom<T>(items: T[], count: number): T[] {
  return shuffle(items).slice(0, count);
}
