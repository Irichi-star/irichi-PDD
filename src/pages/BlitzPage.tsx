import { useState } from 'react';
import { Link } from 'react-router-dom';
import BlitzRunner from '../components/BlitzRunner';
import PageHeader from '../components/PageHeader';
import { BLITZ_LIVES, BLITZ_SECONDS, loadBlitzRecord } from '../lib/blitz';

export default function BlitzPage() {
  const [runKey, setRunKey] = useState<number | null>(null);

  if (runKey !== null) {
    return (
      <div className="page-stack">
        <PageHeader
          backTo="/"
          backLabel="На главную"
          title="Блиц"
          subtitle={`${BLITZ_SECONDS} секунд · ${BLITZ_LIVES} жизни · верю или не верю`}
        />
        <BlitzRunner
          key={runKey}
          onRestart={() => setRunKey(Date.now())}
          onExit={() => setRunKey(null)}
        />
      </div>
    );
  }

  const record = loadBlitzRecord();

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/"
        backLabel="На главную"
        title="Блиц"
        subtitle="Мини-игра по билетам: на экране один вариант ответа — решите, верный он или ловушка."
      />

      <section className="intro">
        <div className="card stack">
          <div className="row">
            <span className="hero__eyebrow">⚡ Блиц</span>
            <span className="chip">{BLITZ_SECONDS} секунд</span>
            <span className="chip">{BLITZ_LIVES} жизни</span>
            <span className="chip">множитель ×5</span>
          </div>
          <h2>Верю — не верю</h2>
          <p className="muted">
            Вопрос и всего один вариант ответа. Решайте на ходу: это точная формулировка из билета или
            подмена одного слова. Разбор показывается сразу, а часы на разборе останавливаются.
          </p>
          <ul className="rules">
            <li>
              <span className="rules__num">1</span>
              <span>
                {BLITZ_SECONDS} секунд «чистого» времени: таймер идёт, только пока утверждение на экране.
              </span>
            </li>
            <li>
              <span className="rules__num">2</span>
              <span>
                Три жизни: ошибка забирает одну. Три промаха — и заезд заканчивается, но разбор остаётся.
              </span>
            </li>
            <li>
              <span className="rules__num">3</span>
              <span>
                Серия верных ответов поднимает множитель до ×5, ответ быстрее 2,5 секунды даёт +5 очков.
              </span>
            </li>
            <li>
              <span className="rules__num">4</span>
              <span>
                Каждый ответ уходит в общую статистику: XP, темы, серия, достижения и «Работа над ошибками».
              </span>
            </li>
          </ul>
          <div className="row" style={{ marginTop: 6 }}>
            <button type="button" className="btn btn--primary btn--lg" onClick={() => setRunKey(Date.now())}>
              Начать заезд
            </button>
            <Link to="/tickets" className="btn btn--ghost">
              Сначала билеты
            </Link>
          </div>
        </div>

        <div className="hero__side">
          <div className="card stack">
            <span className="card__label">Личный рекорд</span>
            <div className="grid grid--2" style={{ gap: 10 }}>
              <div className="stat">
                <div className="stat__value">{record.bestScore}</div>
                <div className="stat__label">Очки</div>
              </div>
              <div className="stat">
                <div className="stat__value">{record.bestCombo}</div>
                <div className="stat__label">Лучшая серия</div>
              </div>
              <div className="stat">
                <div className="stat__value">{record.bestAnswered}</div>
                <div className="stat__label">Утверждений за заезд</div>
              </div>
              <div className="stat">
                <div className="stat__value">{record.runs}</div>
                <div className="stat__label">Заездов</div>
              </div>
            </div>
          </div>

          <div className="card card--tight stack">
            <span className="card__label">Зачем это</span>
            <p className="muted small">
              Блиц тренирует распознавание формулировок: дистракторы в билетах отличаются одним словом.
              Короткий заезд разбавляет зубрёжку, а промахи автоматически попадают в работу над ошибками.
            </p>
            <Link to="/mistakes" className="section-head__link">
              Повторить ошибки →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
