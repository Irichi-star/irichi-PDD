import { useEffect, useRef, useState } from 'react';
import { questionsById } from '../data';
import { formatDuration } from '../lib/format';
import { playSound } from '../lib/sound';
import { completeRun, getProfile, recordAnswer, saveRun, type RunResult } from '../lib/store';
import type { AnswerRecord, RunSession } from '../types';
import ProgressBar from './ProgressBar';
import QuestionCard from './QuestionCard';
import RunResultView from './RunResultView';

type Props = {
  session: RunSession;
  onExit: () => void;
  onRestart: () => void;
  exitLabel?: string;
};

export default function ExamRunner({ session: initialSession, onExit, onRestart, exitLabel = 'К экзамену' }: Props) {
  const [session, setSession] = useState<RunSession>(() => ({ ...initialSession, lastTickAt: Date.now() }));
  const [selected, setSelected] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<RunResult | null>(null);
  const finishedRef = useRef(false);
  const questionStartRef = useRef(Date.now());

  useEffect(() => {
    saveRun(session);
  }, [session]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const limitMs = (session.limitSec ?? 20 * 60) * 1000;
  const liveElapsed = session.finished
    ? session.elapsedMs
    : session.elapsedMs + Math.max(0, now - session.lastTickAt);
  const remainingMs = Math.max(0, limitMs - liveElapsed);
  const total = session.queue.length;
  const questionId = session.queue[session.index];
  const question = questionId ? questionsById.get(questionId) : undefined;

  const finish = (target: RunSession) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const stamp = Date.now();
    const missing = Math.max(0, target.queue.length - target.records.length);
    const records: AnswerRecord[] =
      missing > 0
        ? [
            ...target.records,
            ...target.queue.slice(target.records.length).map((id) => ({
              questionId: id,
              chosen: -1,
              correct: false,
              spentMs: 0,
            })),
          ]
        : target.records;
    const final: RunSession = {
      ...target,
      records,
      elapsedMs: Math.min(limitMs, target.elapsedMs),
      lastTickAt: stamp,
      finished: true,
      finishedAt: stamp,
    };
    setSession(final);
    saveRun(final);
    setResult(completeRun(final));
    playSound('finish', getProfile().settings.sound);
  };

  useEffect(() => {
    if (finishedRef.current || session.finished) return;
    if (remainingMs <= 0) {
      finish({ ...session, elapsedMs: limitMs });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs, session]);

  const choose = (index: number) => {
    if (session.finished) return;
    setSelected(index);
  };

  const confirm = () => {
    if (selected === null || session.finished || !question || finishedRef.current) return;
    const stamp = Date.now();
    const correct = selected === question.correct;
    recordAnswer(question, correct, correct ? 1 : 0);
    playSound(correct ? 'correct' : 'wrong', getProfile().settings.sound);

    const elapsed = session.elapsedMs + Math.max(0, stamp - session.lastTickAt);
    const next: RunSession = {
      ...session,
      records: [
        ...session.records,
        {
          questionId: question.id,
          chosen: selected,
          correct,
          spentMs: Math.max(0, stamp - questionStartRef.current),
        },
      ],
      index: session.index + 1,
      elapsedMs: elapsed,
      lastTickAt: stamp,
    };

    if (next.index >= next.queue.length || elapsed >= limitMs) {
      finish({ ...next, elapsedMs: Math.min(elapsed, limitMs) });
      return;
    }

    setSession(next);
    setSelected(null);
    setNow(stamp);
    questionStartRef.current = stamp;
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (session.finished) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const value = Number(event.key);
      if (Number.isInteger(value) && value >= 1 && value <= (question?.answers.length ?? 0)) {
        event.preventDefault();
        choose(value - 1);
        return;
      }
      if (event.key === 'Enter' && selected !== null) {
        event.preventDefault();
        confirm();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const exit = () => {
    if (!session.finished) saveRun(session);
    onExit();
  };

  const finishEarly = () => {
    if (session.finished) return;
    const stamp = Date.now();
    finish({
      ...session,
      elapsedMs: session.elapsedMs + Math.max(0, stamp - session.lastTickAt),
    });
  };

  if (session.finished) {
    if (!result) return <div className="card muted">Считаем результат…</div>;
    return (
      <RunResultView
        session={session}
        result={result}
        onRestart={onRestart}
        onExit={exit}
        restartLabel="Новый экзамен"
        exitLabel={exitLabel}
      />
    );
  }

  if (!question) return null;

  const answered = session.records.length;
  const low = remainingMs <= 60_000;

  return (
    <div className="runner">
      <div className="runner__top">
        <div>
          <div className="runner__title">{session.title}</div>
          <div className="runner__subtitle">{session.subtitle}</div>
        </div>
        <div className="runner__hud">
          <span className={`hud-chip${low ? ' is-low' : ''}`}>⏳ {formatDuration(remainingMs)}</span>
          <span className="hud-chip">
            Вопрос {session.index + 1}/{total}
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={finishEarly}>
            Завершить
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={exit}>
            Выйти
          </button>
        </div>
      </div>

      <div className="runner__bar">
        <ProgressBar value={answered} max={total} />
        <div className="runner__counters">
          <span>
            Отвечено {answered} из {total}
          </span>
          <span>Порог сдачи: 18 из 20 · ошибок не более 2</span>
        </div>
      </div>

      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <div className="runner__body">
          <QuestionCard
            question={question}
            selected={selected}
            revealed={false}
            onSelect={choose}
            label={`Вопрос ${session.index + 1} из ${total}`}
            showTopics={false}
            headerRight={<span className="chip">Без подсказок</span>}
          />

          <div className="runner__footer" style={{ marginTop: 18 }}>
            <span className="runner__hint">
              Клавиши <span className="kbd">1</span>–<span className="kbd">{question.answers.length}</span> — выбрать,{' '}
              <span className="kbd">Enter</span> — ответить
            </span>
            <button type="button" className="btn btn--primary" disabled={selected === null} onClick={confirm}>
              {session.index >= total - 1 ? 'Завершить экзамен' : 'Ответить и далее'}
            </button>
          </div>
        </div>

        <aside className="card stack">
          <div className="row row--between">
            <h3>Палитра</h3>
            <span className="chip">
              {answered}/{total}
            </span>
          </div>
          <div className="palette">
            {session.queue.map((id, index) => {
              const done = index < session.index;
              const classes = [
                'palette__item',
                done ? 'is-answered' : '',
                index === session.index ? 'is-current' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <div
                  key={`${id}-${index}`}
                  className={classes}
                  title={done ? 'Ответ уже дан' : index === session.index ? 'Текущий вопрос' : 'Впереди'}
                >
                  {index + 1}
                </div>
              );
            })}
          </div>
          <p className="muted small">
            Ответы проверяются только после завершения экзамена — как в ГИБДД. До этого правильность не
            подсказывается.
          </p>
          <button type="button" className="btn btn--ghost btn--sm" onClick={finishEarly}>
            Завершить экзамен досрочно
          </button>
        </aside>
      </div>
    </div>
  );
}
