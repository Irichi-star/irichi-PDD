import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import QuizRunner from '../components/QuizRunner';
import { questionNumberLabel, questionsById, themeTitle } from '../data';
import { plural } from '../lib/format';
import { favoritesSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, toggleFavorite, useProfile } from '../lib/store';
import type { RunSession } from '../types';

export default function FavoritesPage() {
  const profile = useProfile();
  const ids = profile.favorites;
  const [session, setSession] = useState<RunSession | null>(() => {
    const saved = loadRun('favorites');
    return saved && !saved.finished ? saved : null;
  });

  const start = () => {
    if (ids.length === 0) return;
    clearRun('favorites');
    const fresh = favoritesSession(ids);
    saveRun(fresh);
    setSession(fresh);
  };

  const exit = () => {
    clearRun('favorites');
    setSession(null);
  };

  const remove = (id: string) => {
    toggleFavorite(id);
  };

  if (session) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/favorites"
          backLabel="К избранному"
          title="Избранное"
          subtitle="Отмеченные вручную вопросы — удобно для сложных ситуаций"
        />
        <QuizRunner
          key={session.startedAt}
          session={session}
          onExit={exit}
          onRestart={start}
          restartLabel="Пройти заново"
          exitLabel="К избранному"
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
          title="Избранное"
          subtitle="Личная подборка вопросов, к которым хочется вернуться."
        />
        <EmptyState
          icon="⭐"
          title="Пока пусто"
          text="Во время тренировки нажмите звёздочку у вопроса — он появится здесь. Можно собрать подборку сложных перекрёстков или знаков."
        >
          <Link to="/tickets" className="btn btn--primary">
            Перейти к билетам
          </Link>
        </EmptyState>
      </div>
    );
  }

  const items = ids
    .map((id) => questionsById.get(id))
    .filter((question): question is NonNullable<ReturnType<typeof questionsById.get>> => Boolean(question));

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/"
        backLabel="На главную"
        title="Избранное"
        subtitle="Отмеченные вопросы сохраняются в браузере вместе с прогрессом."
        actions={
          <button
            type="button"
            className="btn btn--primary"
            onClick={start}
            disabled={items.length === 0}
          >
            Пройти {items.length} {plural(items.length, ['вопрос', 'вопроса', 'вопросов'])}
          </button>
        }
      />

      <section className="card stack">
        <div className="section-head">
          <h3>Сохранённые вопросы</h3>
          <span className="chip">{items.length}</span>
        </div>
        <div className="list-plain">
          {items.map((question) => (
            <div key={question.id} className="session-row">
              <div>
                <Link to={`/tickets/${question.ticket}`} className="session-row__question">
                  {question.text}
                </Link>
                <div className="session-row__meta">
                  {questionNumberLabel(question)}
                  {question.topics[0] ? ` · ${themeTitle(question.topics[0])}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => remove(question.id)}
                aria-label="Убрать из избранного"
              >
                Убрать
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
