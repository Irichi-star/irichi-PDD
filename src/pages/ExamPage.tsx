import { useState } from 'react';
import { Link } from 'react-router-dom';
import ExamRunner from '../components/ExamRunner';
import PageHeader from '../components/PageHeader';
import { examSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, useProfile } from '../lib/store';
import type { RunSession } from '../types';

export default function ExamPage() {
  const profile = useProfile();
  const [session, setSession] = useState<RunSession | null>(() => {
    const saved = loadRun('exam');
    return saved && !saved.finished ? saved : null;
  });

  const start = () => {
    clearRun('exam');
    const fresh = examSession();
    saveRun(fresh);
    setSession(fresh);
  };

  const exit = () => {
    clearRun('exam');
    setSession(null);
  };

  if (session) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/"
          backLabel="На главную"
          title="Экзамен"
          subtitle="20 вопросов · 20 минут · проверка в конце, как в ГИБДД"
        />
        <ExamRunner key={session.startedAt} session={session} onExit={exit} onRestart={start} />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/"
        backLabel="На главную"
        title="Экзамен"
        subtitle="Формат ГИБДД: 20 случайных вопросов из всех билетов, 20 минут и не более двух ошибок."
      />

      <section className="intro">
        <div className="card stack">
          <div className="row">
            <span className="hero__eyebrow">🎓 Экзамен</span>
            <span className="chip">20 вопросов</span>
            <span className="chip">20 минут</span>
          </div>
          <h2>Проверьте себя по-настоящему</h2>
          <p className="muted">
            Вопросы берутся случайно из всех 800. До нажатия «Ответить» можно поменять вариант, но
            правильность не подсвечивается — как на реальном экзамене.
          </p>
          <ul className="rules">
            <li>
              <span className="rules__num">1</span>
              <span>20 вопросов, по одному правильному ответу в каждом.</span>
            </li>
            <li>
              <span className="rules__num">2</span>
              <span>20 минут на всё. Когда время выйдет, экзамен завершится автоматически.</span>
            </li>
            <li>
              <span className="rules__num">3</span>
              <span>Порог сдачи — 18 верных ответов. Три ошибки и больше — не сдано.</span>
            </li>
            <li>
              <span className="rules__num">4</span>
              <span>Разбор ошибок с пояснениями — сразу после результата.</span>
            </li>
          </ul>
          <div className="row" style={{ marginTop: 6 }}>
            <button type="button" className="btn btn--primary btn--lg" onClick={start}>
              Начать экзамен
            </button>
            <Link to="/tickets" className="btn btn--ghost">
              Сначала билеты
            </Link>
          </div>
        </div>

        <div className="hero__side">
          <div className="card stack">
            <span className="card__label">Статистика экзаменов</span>
            <div className="grid grid--2" style={{ gap: 10 }}>
              <div className="stat">
                <div className="stat__value">{profile.counters.examsPassed}</div>
                <div className="stat__label">Сдано</div>
              </div>
              <div className="stat">
                <div className="stat__value">{profile.counters.examsFailed}</div>
                <div className="stat__label">Не сдано</div>
              </div>
              <div className="stat">
                <div className="stat__value">{profile.counters.examPerfect}</div>
                <div className="stat__label">На 20/20</div>
              </div>
              <div className="stat">
                <div className="stat__value">
                  {profile.counters.examsPassed + profile.counters.examsFailed}
                </div>
                <div className="stat__label">Всего попыток</div>
              </div>
            </div>
          </div>

          <div className="card card--tight stack">
            <span className="card__label">Перед стартом</span>
            <p className="muted small">
              Экзамен прерывается при выходе — попытка не сохраняется. Если нужно просто потренироваться
              без таймера, пройдите билет или тему.
            </p>
            <Link to="/mistakes" className="section-head__link">
              Повторить ошибки перед экзаменом →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
