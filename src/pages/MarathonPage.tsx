import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import QuizRunner from '../components/QuizRunner';
import { marathonQueue, meta } from '../data';
import { formatDuration, questionsLabel } from '../lib/format';
import { marathonSession, nextMarathonSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, useProfile } from '../lib/store';
import type { RunSession } from '../types';

export default function MarathonPage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const [session, setSession] = useState<RunSession | null>(() => {
    const saved = loadRun('marathon');
    return saved && !saved.finished ? saved : null;
  });

  const start = () => {
    clearRun('marathon');
    const fresh = marathonSession();
    saveRun(fresh);
    setSession(fresh);
  };

  const repeatWrong = (base: RunSession) => {
    const next = nextMarathonSession(base, true);
    if (next.queue.length === 0) return;
    saveRun(next);
    setSession(next);
  };

  const exit = () => {
    if (session?.finished) clearRun('marathon');
    navigate('/');
  };

  if (session) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/"
          backLabel="На главную"
          title="Марафон 800"
          subtitle="Все вопросы подряд · ошибки можно повторить отдельным кругом"
        />
        <QuizRunner
          key={session.startedAt}
          session={session}
          onExit={exit}
          onRestart={start}
          onRepeatWrong={() => repeatWrong(session)}
          restartLabel="Новый марафон"
          exitLabel="На главную"
        />
      </div>
    );
  }

  const best = profile.marathon;

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/"
        backLabel="На главную"
        title="Марафон 800"
        subtitle="Проверка на выносливость: все вопросы базы по порядку, без лимита времени."
      />

      <section className="intro">
        <div className="card stack">
          <div className="row">
            <span className="hero__eyebrow">🏁 Марафон</span>
            <span className="chip">{questionsLabel(marathonQueue.length)}</span>
          </div>
          <h2>Один заезд — вся база ПДД</h2>
          <p className="muted">
            Вопросы идут по порядку: билет 1 вопрос 1, затем билет 1 вопрос 2 и так до билета 40. Можно
            выйти в любой момент — прогресс сохранится, и вы продолжите с того же места.
          </p>
          <ul className="rules">
            <li>
              <span className="rules__num">1</span>
              <span>
                {meta.questions} вопросов подряд. Отвечать нужно на каждый — пропусков нет.
              </span>
            </li>
            <li>
              <span className="rules__num">2</span>
              <span>После каждого ответа — пояснение. Время не ограничено, но фиксируется.</span>
            </li>
            <li>
              <span className="rules__num">3</span>
              <span>
                Ошибки собираются в отдельный круг: после финиша можно пройти только их и закрепить.
              </span>
            </li>
            <li>
              <span className="rules__num">4</span>
              <span>За полный марафон — 200 XP, за марафон без ошибок — ещё 300 XP.</span>
            </li>
          </ul>
          <div className="row" style={{ marginTop: 6 }}>
            <button type="button" className="btn btn--primary btn--lg" onClick={start}>
              Начать марафон
            </button>
            <Link to="/exam" className="btn btn--ghost">
              Сначала экзамен
            </Link>
          </div>
        </div>

        <div className="hero__side">
          <div className="card stack">
            <span className="card__label">Личные рекорды</span>
            <div className="grid grid--2" style={{ gap: 10 }}>
              <div className="stat">
                <div className="stat__value">{profile.counters.marathonFinished}</div>
                <div className="stat__label">Пройдено марафонов</div>
              </div>
              <div className="stat">
                <div className="stat__value">{profile.counters.marathonPerfect}</div>
                <div className="stat__label">Без ошибок</div>
              </div>
              <div className="stat">
                <div className="stat__value">
                  {best.bestTimeMs === null ? '—' : formatDuration(best.bestTimeMs)}
                </div>
                <div className="stat__label">Лучшее время</div>
              </div>
              <div className="stat">
                <div className="stat__value">
                  {best.bestAccuracy === null ? '—' : `${Math.round(best.bestAccuracy * 100)}%`}
                </div>
                <div className="stat__label">Лучшая точность</div>
              </div>
            </div>
          </div>

          <div className="card card--tight stack">
            <span className="card__label">Совет</span>
            <p className="muted small">
              Не гонитесь за скоростью: ошибки в марафоне автоматически попадают в «Работу над ошибками».
              После круга ошибок возвращайтесь в билеты — так база закрепляется равномерно.
            </p>
            <Link to="/mistakes" className="section-head__link">
              Открыть работу над ошибками →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
