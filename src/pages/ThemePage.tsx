import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import QuizRunner from '../components/QuizRunner';
import { themeBySlug } from '../data';
import { questionsLabel } from '../lib/format';
import { themeSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, useProfile } from '../lib/store';
import type { RunSession, Theme } from '../types';

function ThemeRunner({ theme }: { theme: Theme }) {
  const navigate = useNavigate();
  const key = `theme:${theme.slug}`;
  const [session, setSession] = useState<RunSession>(() => {
    const saved = loadRun(key);
    if (saved && saved.kind === 'theme' && !saved.finished) return saved;
    return themeSession(theme.slug, theme.title, theme.questions);
  });

  const restart = () => {
    clearRun(key);
    const fresh = themeSession(theme.slug, theme.title, theme.questions);
    saveRun(fresh);
    setSession(fresh);
  };

  const exit = () => {
    if (session.finished) clearRun(key);
    navigate('/themes');
  };

  return (
    <QuizRunner
      key={session.startedAt}
      session={session}
      onExit={exit}
      onRestart={restart}
      restartLabel="Новая подборка"
      exitLabel="К темам"
    />
  );
}

export default function ThemePage() {
  const { slug } = useParams();
  const profile = useProfile();
  const theme = slug ? themeBySlug.get(slug) : undefined;

  if (!theme) {
    return (
      <EmptyState
        icon="🧭"
        title="Тема не найдена"
        text="Такой темы нет в базе. Посмотрите список доступных тем и выберите нужную."
      >
        <Link to="/themes" className="btn btn--primary">
          К списку тем
        </Link>
      </EmptyState>
    );
  }

  const stat = profile.themes[theme.slug];

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/themes"
        backLabel="Все темы"
        title={theme.title}
        subtitle={`${questionsLabel(theme.questions.length)} в базе · в тренировке до 20 случайных вопросов`}
        actions={
          stat ? (
            <span className="chip chip--success">
              Лучший результат: {stat.correct}/{stat.total}
            </span>
          ) : undefined
        }
      />
      <ThemeRunner key={theme.slug} theme={theme} />
    </div>
  );
}
