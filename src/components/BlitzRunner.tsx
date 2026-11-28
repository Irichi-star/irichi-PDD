import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { imageUrl, questionNumberLabel } from '../data';
import {
  BLITZ_LIVES,
  BLITZ_SECONDS,
  comboMultiplier,
  createBlitzDeck,
  drawStatement,
  loadBlitzRecord,
  saveBlitzRecord,
  scoreFor,
  type BlitzDeck,
  type BlitzRecord,
  type BlitzStatement,
  type BlitzTotals,
} from '../lib/blitz';
import { formatPercent, plural } from '../lib/format';
import { recordAnswer, useProfile } from '../lib/store';
import type { Question } from '../types';
import QuestionReview from './QuestionReview';

type Phase = 'ask' | 'reveal' | 'over';

type Missed = { question: Question; shown: number; truthy: boolean };

type Props = {
  onRestart: () => void;
  onExit: () => void;
};

const TIMER_TICK_MS = 100;
const TOTAL_MS = BLITZ_SECONDS * 1000;

export default function BlitzRunner({ onRestart, onExit }: Props) {
  const profile = useProfile();
  const startXpRef = useRef(profile.xp);

  // Колода живёт в ref: тасуем её на месте, рендер для этого не нужен.
  const deckRef = useRef<BlitzDeck | null>(null);
  if (deckRef.current === null) deckRef.current = createBlitzDeck();
  const deck = deckRef.current;

  const remainingRef = useRef(TOTAL_MS);
  const deadlineRef = useRef(Date.now() + TOTAL_MS);
  const shownAtRef = useRef(Date.now());
  const finishedRef = useRef(false);
  // Синхронный дубль фазы: страхует от повторного ответа при автоповторе клавиши.
  const phaseRef = useRef<Phase>('ask');
  // Счёт для итогов держим в ref: таймер не должен зависеть от свежести замыкания.
  const totalsRef = useRef<BlitzTotals>({ score: 0, bestCombo: 0, answered: 0 });

  const [phase, setPhase] = useState<Phase>('ask');
  const [statement, setStatement] = useState<BlitzStatement>(() => drawStatement(deck));
  const [remainingMs, setRemainingMs] = useState(TOTAL_MS);
  const [lives, setLives] = useState(BLITZ_LIVES);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [right, setRight] = useState(0);
  const [lastRight, setLastRight] = useState<boolean | null>(null);
  const [lastGain, setLastGain] = useState(0);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [record, setRecord] = useState<BlitzRecord>(loadBlitzRecord);
  const [newBest, setNewBest] = useState(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    phaseRef.current = 'over';
    const saved = saveBlitzRecord(totalsRef.current);
    setRecord(saved.record);
    setNewBest(saved.newBest);
    setPhase('over');
  }, []);

  useEffect(() => {
    if (phase !== 'ask') return undefined;
    const id = window.setInterval(() => {
      const left = deadlineRef.current - Date.now();
      if (left <= 0) {
        remainingRef.current = 0;
        setRemainingMs(0);
        finish();
        return;
      }
      remainingRef.current = left;
      setRemainingMs(left);
    }, TIMER_TICK_MS);
    return () => window.clearInterval(id);
  }, [phase, finish]);

  const answer = (verdict: boolean) => {
    if (phaseRef.current !== 'ask' || finishedRef.current) return;
    phaseRef.current = 'reveal';
    const { question, shown, truthy } = statement;
    const isRight = verdict === truthy;
    const spentMs = Math.max(0, Date.now() - shownAtRef.current);
    const nextCombo = isRight ? combo + 1 : 0;
    const gain = isRight ? scoreFor(nextCombo, spentMs) : 0;
    const nextLives = isRight ? lives : lives - 1;

    // Учёт ответа общий с остальными режимами: XP, темы, серия, ошибки, достижения.
    recordAnswer(question, isRight, nextCombo);

    const totals: BlitzTotals = {
      score: score + gain,
      bestCombo: Math.max(bestCombo, nextCombo),
      answered: answered + 1,
    };
    totalsRef.current = totals;

    setCombo(nextCombo);
    setBestCombo(totals.bestCombo);
    setScore(totals.score);
    setAnswered(totals.answered);
    setLastGain(gain);
    setLastRight(isRight);
    setLives(nextLives);
    if (isRight) setRight((prev) => prev + 1);
    else setMissed((prev) => [...prev, { question, shown, truthy }]);
    setPhase('reveal');
  };

  const advance = () => {
    if (phaseRef.current !== 'reveal' || finishedRef.current) return;
    if (lives <= 0) {
      finish();
      return;
    }
    phaseRef.current = 'ask';
    const stamp = Date.now();
    deadlineRef.current = stamp + remainingRef.current;
    shownAtRef.current = stamp;
    setStatement(drawStatement(deck));
    setLastRight(null);
    setLastGain(0);
    setPhase('ask');
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (phaseRef.current === 'ask') {
        if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          answer(true);
        } else if (event.key === 'ArrowLeft' || event.key === 'Backspace') {
          event.preventDefault();
          answer(false);
        }
        return;
      }
      if (phaseRef.current === 'reveal' && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight')) {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  if (phase === 'over') {
    const xpGained = Math.max(0, profile.xp - startXpRef.current);

    return (
      <div className="result">
        <section className="result__hero">
          <div className="result__badge" aria-hidden="true">
            {newBest ? '🏆' : '🚦'}
          </div>
          <div style={{ minWidth: 220, flex: 1 }}>
            <h2 className="result__title">{newBest ? 'Новый рекорд!' : 'Заезд завершён'}</h2>
            <p className="result__sub">
              {lives <= 0
                ? 'Три жизни закончились — зато каждый ответ уже ушёл в статистику.'
                : `Время вышло: ${right} из ${answered} утверждений разобрано верно.`}
            </p>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              <span className="chip">Блиц · {BLITZ_SECONDS} секунд</span>
              <span className="chip">Рекорд: {record.bestScore}</span>
              <span className="chip">Заездов: {record.runs}</span>
            </div>
          </div>
        </section>

        <div className="result__grid">
          <div className="metric">
            <div className="metric__value accent">{score}</div>
            <div className="metric__label">Очки</div>
          </div>
          <div className="metric">
            <div className="metric__value">
              {right} / {answered}
            </div>
            <div className="metric__label">Разобрано верно</div>
          </div>
          <div className="metric">
            <div className="metric__value">{formatPercent(right, answered)}</div>
            <div className="metric__label">Точность</div>
          </div>
          <div className="metric">
            <div className="metric__value">{bestCombo}</div>
            <div className="metric__label">Лучшая серия</div>
          </div>
          <div className="metric">
            <div className="metric__value">+{xpGained}</div>
            <div className="metric__label">XP в профиль</div>
          </div>
        </div>

        <div className="result__actions">
          <button type="button" className="btn btn--primary" onClick={onRestart}>
            Ещё заезд
          </button>
          {missed.length > 0 && (
            <Link to="/mistakes" className="btn">
              Работа над ошибками
            </Link>
          )}
          <Link to="/tickets" className="btn btn--ghost">
            К билетам
          </Link>
          <button type="button" className="btn btn--ghost" onClick={onExit}>
            Выйти
          </button>
        </div>

        <section className="review">
          <div className="review__head">
            <h3>Разбор {missed.length > 0 ? 'ошибок' : 'заезда'}</h3>
            {missed.length === 0 ? (
              <span className="chip chip--success">Ни одного промаха</span>
            ) : (
              <span className="chip chip--danger">
                {missed.length} {plural(missed.length, ['ошибка', 'ошибки', 'ошибок'])}
              </span>
            )}
          </div>

          {missed.length === 0 ? (
            <div className="card card--tight muted small">
              Все утверждения разобраны верно — повторять нечего. Попробуйте побить рекорд.
            </div>
          ) : (
            missed.map((item, index) => (
              <QuestionReview
                key={`missed-${item.question.id}-${index}`}
                question={item.question}
                chosen={null}
                statusLabel={item.truthy ? 'Забраковали верный ответ' : 'Поверили в ловушку'}
                note={`Утверждение: «${item.question.answers[item.shown]}»`}
              />
            ))
          )}
        </section>
      </div>
    );
  }

  const question = statement.question;
  const image = imageUrl(question);
  const revealing = phase === 'reveal';
  const percent = Math.max(0, Math.min(100, (remainingMs / TOTAL_MS) * 100));
  const tone = percent > 50 ? 'ok' : percent > 20 ? 'warn' : 'danger';
  const claimClass = `blitz__claim${
    revealing ? (lastRight ? ' blitz__claim--right' : ' blitz__claim--wrong') : ''
  }`;

  return (
    <div className="blitz">
      <div className="blitz__hud">
        <span className="hud-chip">🏁 {score}</span>
        <span className={`hud-chip${lives === 1 ? ' is-low' : ''}`}>❤️ {Math.max(0, lives)}</span>
        <span className={`hud-chip${combo >= 2 ? ' hud-chip--combo' : ''}`}>
          🔥 {combo} · ×{comboMultiplier(combo)}
        </span>
        <span className="hud-chip">✓ {right}</span>
        <span className={`hud-chip${remainingMs <= 10000 ? ' is-low' : ''}`}>
          ⏱ {Math.ceil(remainingMs / 1000)} с
        </span>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onExit}>
          Выйти
        </button>
      </div>

      <div
        className="blitz__timer"
        role="progressbar"
        aria-label="Время заезда"
        aria-valuemin={0}
        aria-valuemax={TOTAL_MS}
        aria-valuenow={Math.round(remainingMs)}
      >
        <span
          className={`blitz__timer-fill blitz__timer-fill--${tone}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="runner__body">
        <div className="question">
          <div className="question__meta">
            <span className="chip chip--accent">{questionNumberLabel(question)}</span>
            <span className="chip">🚦 Блиц</span>
          </div>

          <h2 className="question__text">{question.text}</h2>

          {image && (
            <img
              className="question__image"
              src={image}
              alt="Дорожная ситуация к вопросу"
              loading="lazy"
              decoding="async"
            />
          )}

          <div className={claimClass}>
            <span className="blitz__claim-label">Утверждение</span>
            <p className="blitz__claim-text">{question.answers[statement.shown]}</p>
          </div>

          {revealing ? (
            <div className={`feedback feedback--${lastRight ? 'correct' : 'wrong'}`}>
              <div className="feedback__title">
                {lastRight ? `✓ Верно · +${lastGain} очков` : '✕ Ошибка · −1 жизнь'}
              </div>
              <div className="feedback__text">
                <div className="blitz__answer-line">
                  Правильный ответ: {question.answers[question.correct]}
                </div>
                <div style={{ marginTop: 6 }}>
                  {question.explanation || 'Пояснение к этому вопросу отсутствует.'}
                </div>
              </div>
            </div>
          ) : (
            <div className="blitz__verdicts">
              <button
                type="button"
                className="btn btn--verdict btn--false"
                onClick={() => answer(false)}
              >
                <span aria-hidden="true">✕</span> Неверно <span className="blitz__verdict-key">←</span>
              </button>
              <button
                type="button"
                className="btn btn--verdict btn--true"
                onClick={() => answer(true)}
              >
                <span aria-hidden="true">✓</span> Верно <span className="blitz__verdict-key">→</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="runner__footer">
        <span className="runner__hint">
          <span className="kbd">←</span> — неверно, <span className="kbd">→</span> — верно,{' '}
          <span className="kbd">Enter</span> — дальше. Множитель ×{comboMultiplier(combo)} растёт каждые три
          верных ответа.
        </span>
        {revealing ? (
          <button type="button" className="btn btn--primary" onClick={advance}>
            {lives <= 0 ? 'Итоги заезда' : 'Дальше'}
          </button>
        ) : (
          <span className="runner__hint muted">Верный ответ или ловушка?</span>
        )}
      </div>
    </div>
  );
}
