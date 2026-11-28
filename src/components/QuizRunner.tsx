import { useEffect, useRef, useState } from 'react';
import { questionsById } from '../data';
import { formatDuration } from '../lib/format';
import { playSound } from '../lib/sound';
import { completeRun, getProfile, recordAnswer, saveRun, type RunResult } from '../lib/store';
import type { RunSession } from '../types';
import ProgressBar from './ProgressBar';
import QuestionCard from './QuestionCard';
import RunResultView from './RunResultView';

type Props = {
  session: RunSession;
  onExit: () => void;
  onRestart: () => void;
  onRepeatWrong?: () => void;
  restartLabel?: string;
  exitLabel?: string;
};

function normalizeSession(session: RunSession): RunSession {
  if (session.finished) return session;
  const base: RunSession = { ...session, lastTickAt: Date.now() };
  // Ответ записан, но «Далее» нажать не успели — продолжаем со следующего вопроса.
  if (base.records.length >= base.queue.length) {
    return { ...base, index: Math.max(0, base.queue.length - 1), finished: true, finishedAt: Date.now() };
  }
  if (base.records.length > base.index) return { ...base, index: base.records.length };
  return base;
}

export default function QuizRunner({
  session: initialSession,
  onExit,
  onRestart,
  onRepeatWrong,
  restartLabel,
  exitLabel,
}: Props) {
  const [session, setSession] = useState<RunSession>(() => normalizeSession(initialSession));
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [combo, setCombo] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);
  const questionStartRef = useRef(Date.now());
  const comboRef = useRef(0);

  useEffect(() => {
    saveRun(session);
  }, [session]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (session.finished && !result) setResult(completeRun(session));
  }, [session, result]);

  const total = session.queue.length;
  const questionId = session.queue[session.index];
  const question = questionId ? questionsById.get(questionId) : undefined;

  const answeredCount = session.records.length;
  const correctCount = session.records.filter((record) => record.correct).length;
  const wrongCount = answeredCount - correctCount;
  const liveElapsed = session.finished
    ? session.elapsedMs
    : session.elapsedMs + Math.max(0, now - session.lastTickAt);
  const isLast = session.index >= total - 1;

  const choose = (index: number) => {
    if (revealed || session.finished || !question) return;
    const correct = index === question.correct;
    const nextCombo = correct ? comboRef.current + 1 : 0;
    comboRef.current = nextCombo;
    setCombo(nextCombo);
    setSelected(index);
    setRevealed(true);
    recordAnswer(question, correct, nextCombo);
    playSound(correct ? 'correct' : 'wrong', getProfile().settings.sound);

    const stamp = Date.now();
    setSession((prev) => ({
      ...prev,
      records: [
        ...prev.records,
        {
          questionId: question.id,
          chosen: index,
          correct,
          spentMs: Math.max(0, stamp - questionStartRef.current),
        },
      ],
      elapsedMs: prev.elapsedMs + Math.max(0, stamp - prev.lastTickAt),
      lastTickAt: stamp,
    }));
    setNow(stamp);
  };

  const advance = () => {
    if (session.finished || !revealed) return;
    const stamp = Date.now();
    if (isLast) {
      const finalSession: RunSession = {
        ...session,
        elapsedMs: session.elapsedMs + Math.max(0, stamp - session.lastTickAt),
        lastTickAt: stamp,
        finished: true,
        finishedAt: stamp,
      };
      setSession(finalSession);
      saveRun(finalSession);
      setResult(completeRun(finalSession));
      playSound('finish', getProfile().settings.sound);
      return;
    }
    setSession((prev) => ({
      ...prev,
      index: prev.index + 1,
      elapsedMs: prev.elapsedMs + Math.max(0, stamp - prev.lastTickAt),
      lastTickAt: stamp,
    }));
    setSelected(null);
    setRevealed(false);
    setNow(stamp);
    questionStartRef.current = stamp;
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (session.finished) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (!revealed) {
        const value = Number(event.key);
        if (Number.isInteger(value) && value >= 1 && value <= (question?.answers.length ?? 0)) {
          event.preventDefault();
          choose(value - 1);
        }
        return;
      }
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const exit = () => {
    saveRun(session);
    onExit();
  };

  if (!question && !session.finished) {
    return (
      <div className="card stack">
        <h2>Вопрос не найден</h2>
        <p className="muted">Похоже, сохранённая сессия повреждена. Начните заново.</p>
        <div>
          <button type="button" className="btn btn--primary" onClick={onRestart}>
            Начать заново
          </button>
        </div>
      </div>
    );
  }

  if (session.finished) {
    if (!result) {
      return <div className="card muted">Считаем результат…</div>;
    }
    return (
      <RunResultView
        session={session}
        result={result}
        onRestart={onRestart}
        onExit={exit}
        onRepeatWrong={onRepeatWrong}
        restartLabel={restartLabel}
        exitLabel={exitLabel}
      />
    );
  }

  if (!question) return null;

  return (
    <div className="runner">
      <div className="runner__top">
        <div>
          <div className="runner__title">{session.title}</div>
          <div className="runner__subtitle">{session.subtitle}</div>
        </div>
        <div className="runner__hud">
          <span className="hud-chip">⏱ {formatDuration(liveElapsed)}</span>
          <span className="hud-chip">✓ {correctCount}</span>
          <span className="hud-chip">✕ {wrongCount}</span>
          {combo >= 2 && <span className="hud-chip hud-chip--combo">🔥 серия {combo}</span>}
          <button type="button" className="btn btn--ghost btn--sm" onClick={exit}>
            Выйти
          </button>
        </div>
      </div>

      <div className="runner__bar">
        <ProgressBar value={answeredCount} max={total} />
        <div className="runner__counters">
          <span>
            Вопрос {Math.min(session.index + 1, total)} из {total}
          </span>
          <span>{total > 0 ? Math.round((answeredCount / total) * 100) : 0}% пройдено</span>
        </div>
      </div>

      <div className="runner__body">
        <QuestionCard
          question={question}
          selected={selected}
          correctIndex={question.correct}
          revealed={revealed}
          onSelect={choose}
          label={`${session.title} · вопрос ${session.index + 1}`}
        />

        {revealed && (
          <div
            className={`feedback feedback--${selected === question.correct ? 'correct' : 'wrong'}`}
            style={{ marginTop: 16 }}
          >
            <div className="feedback__title">
              {selected === question.correct ? '✓ Верно!' : '✕ Ошибка'}
              {selected === question.correct && combo >= 3 ? ` · серия ${combo}` : ''}
            </div>
            <div className="feedback__text">
              {question.explanation || 'Пояснение к этому вопросу отсутствует.'}
            </div>
          </div>
        )}
      </div>

      <div className="runner__footer">
        <span className="runner__hint">
          Клавиши <span className="kbd">1</span>–<span className="kbd">{question.answers.length}</span> — ответ,{' '}
          <span className="kbd">Enter</span> — далее
        </span>
        {revealed ? (
          <button type="button" className="btn btn--primary" onClick={advance}>
            {isLast ? 'Показать результат' : 'Далее'}
          </button>
        ) : (
          <span className="runner__hint muted">Выберите один из вариантов</span>
        )}
      </div>
    </div>
  );
}
