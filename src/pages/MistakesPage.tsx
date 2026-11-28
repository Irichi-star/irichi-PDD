import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import QuizRunner from '../components/QuizRunner';
import { questionNumberLabel, questionsById } from '../data';
import { mistakeIds } from '../lib/achievements';
import { plural } from '../lib/format';
import { mistakesSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, useProfile, type MistakeEntry } from '../lib/store';
import type { Question, RunSession } from '../types';

const PREVIEW_LIMIT = 20;

type MistakeItem = { question: Question; entry: MistakeEntry };

export default function MistakesPage() {
  const profile = useProfile();
  const ids = mistakeIds(profile);
  const [session, setSession] = useState<RunSession | null>(() => {
    const saved = loadRun('mistakes');
    return saved && !saved.finished ? saved : null;
  });

  const start = () => {
    if (ids.length === 0) return;
    clearRun('mistakes');
    const fresh = mistakesSession(ids);
    saveRun(fresh);
    setSession(fresh);
  };

  const exit = () => {
    clearRun('mistakes');
    setSession(null);
  };

  if (session) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/mistakes"
          backLabel="К ошибкам"
          title="Работа над ошибками"
          subtitle="Отвечайте заново: верный ответ закрывает вопрос, ошибка возвращает его в список"
        />
        <QuizRunner
          key={session.startedAt}
          session={session}
          onExit={exit}
          onRestart={start}
          restartLabel="Ещё раз"
          exitLabel="К ошибкам"
        />
      </div>
    );
  }

  if (ids.length === 0) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/"
          backLabel="На главную"
          title="Работа над ошибками"
          subtitle="Здесь собираются вопросы, в которых вы ошиблись в последний раз."
        />
        <EmptyState
          icon="🧹"
          title="Ошибок пока нет"
          text="Это отличный знак. Продолжайте тренироваться: как только ошибётесь, вопрос появится здесь автоматически."
        >
          <Link to="/tickets" className="btn btn--primary">
            Перейти к билетам
          </Link>
        </EmptyState>
      </div>
    );
  }

  const entries: MistakeItem[] = [];
  for (const id of ids) {
    const question = questionsById.get(id);
    const entry = profile.mistakes[id];
    if (question && entry) entries.push({ question, entry });
  }
  entries.sort((a, b) => b.entry.lastAt - a.entry.lastAt);

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/"
        backLabel="На главную"
        title="Работа над ошибками"
        subtitle="Вопросы, где последний ответ был неверным. Верный ответ в тренировке убирает вопрос из списка."
        actions={
          <button type="button" className="btn btn--primary" onClick={start}>
            Тренировать {ids.length} {plural(ids.length, ['вопрос', 'вопроса', 'вопросов'])}
          </button>
        }
      />

      <div className="card stack">
        <div className="row row--between">
          <span className="card__label">В очереди</span>
          <span className="chip chip--danger">
            {ids.length} {plural(ids.length, ['вопрос', 'вопроса', 'вопросов'])}
          </span>
        </div>
        <p className="muted small">
          Тренировка собирается из текущего списка. Если ответить верно, вопрос закроется; если снова
          ошибиться — останется.
        </p>
      </div>

      <section className="card stack">
        <div className="section-head">
          <h3>Последние ошибки</h3>
          <span className="chip">Показаны {Math.min(entries.length, PREVIEW_LIMIT)}</span>
        </div>
        <div className="list-plain">
          {entries.slice(0, PREVIEW_LIMIT).map(({ question, entry }) => (
            <Link key={question.id} to={`/tickets/${question.ticket}`} className="session-row">
              <div>
                <div className="session-row__question">{question.text}</div>
                <div className="session-row__meta">
                  {questionNumberLabel(question)} · ошибок: {entry.wrong}
                </div>
              </div>
              <div className="session-row__score">→</div>
            </Link>
          ))}
        </div>
        {entries.length > PREVIEW_LIMIT && (
          <p className="muted small">И ещё {entries.length - PREVIEW_LIMIT} вопросов — все они попадут в тренировку.</p>
        )}
      </section>
    </div>
  );
}
