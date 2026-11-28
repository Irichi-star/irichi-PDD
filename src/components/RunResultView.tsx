import { questionsById } from '../data';
import { formatDuration, formatPercent, plural } from '../lib/format';
import type { RunResult } from '../lib/store';
import type { Question, RunSession } from '../types';
import QuestionReview from './QuestionReview';

type Props = {
  session: RunSession;
  result: RunResult;
  onRestart: () => void;
  onExit: () => void;
  onRepeatWrong?: () => void;
  restartLabel?: string;
  exitLabel?: string;
};

const REVIEW_LIMIT = 50;

export default function RunResultView({
  session,
  result,
  onRestart,
  onExit,
  onRepeatWrong,
  restartLabel = 'Ещё раз',
  exitLabel = 'К списку',
}: Props) {
  const { total, correct, wrong, durationMs, passed, perfect, wrongIds, bonusXp } = result;

  const examFailed = passed === false;
  const fail = examFailed;

  let badge = '✅';
  let title = 'Заезд завершён';

  if (session.kind === 'exam') {
    badge = passed ? '🎓' : '⚠️';
    title = passed ? 'Экзамен сдан!' : 'Экзамен не сдан';
  } else if (perfect) {
    badge = '🏆';
    title =
      session.kind === 'marathon'
        ? 'Марафон без ошибок!'
        : session.kind === 'ticket'
          ? 'Билет без ошибок!'
          : session.kind === 'theme'
            ? 'Тема без ошибок!'
            : 'Ни одной ошибки!';
  } else if (session.kind === 'marathon') {
    title = session.round > 1 ? 'Круг ошибок пройден' : 'Марафон завершён';
  } else if (session.kind === 'ticket') {
    title = 'Билет пройден';
  } else if (session.kind === 'theme') {
    title = 'Тема пройдена';
  }

  const subtitle =
    session.kind === 'exam'
      ? `Порог экзамена: не более 2 ошибок. У вас ${wrong} ${plural(wrong, ['ошибка', 'ошибки', 'ошибок'])}.`
      : perfect
        ? 'Идеальная точность — можно переходить к следующему блоку.'
        : `Верно ${correct} из ${total}. Ниже — разбор ошибок с пояснениями ПДД.`;

  const recordsById = new Map(session.records.map((record) => [record.questionId, record]));
  const reviewed = wrongIds
    .map((id) => ({ question: questionsById.get(id), chosen: recordsById.get(id)?.chosen ?? null }))
    .filter((item): item is { question: Question; chosen: number | null } => Boolean(item.question));

  return (
    <div className="result">
      <section className={`result__hero${fail ? ' result__hero--fail' : ''}`}>
        <div className="result__badge" aria-hidden="true">
          {badge}
        </div>
        <div style={{ minWidth: 220, flex: 1 }}>
          <h2 className="result__title">{title}</h2>
          <p className="result__sub">{subtitle}</p>
          <div className="row" style={{ marginTop: 10, gap: 6 }}>
            <span className="chip">{session.title}</span>
            {session.round > 1 && <span className="chip">Круг {session.round}</span>}
            {perfect && total > 0 && <span className="chip chip--success">100% точность</span>}
            {passed === true && <span className="chip chip--success">Порог пройден</span>}
          </div>
        </div>
      </section>

      <div className="result__grid">
        <div className="metric">
          <div className="metric__value">
            {correct} / {total}
          </div>
          <div className="metric__label">Верных ответов</div>
        </div>
        <div className="metric">
          <div className="metric__value">{formatPercent(correct, total)}</div>
          <div className="metric__label">Точность</div>
        </div>
        <div className="metric">
          <div className="metric__value">{formatDuration(durationMs)}</div>
          <div className="metric__label">Время</div>
        </div>
        <div className="metric">
          <div className="metric__value">{wrong}</div>
          <div className="metric__label">Ошибок</div>
        </div>
        <div className="metric">
          <div className="metric__value accent">+{bonusXp}</div>
          <div className="metric__label">Бонус XP</div>
        </div>
      </div>

      <div className="result__actions">
        <button type="button" className="btn btn--primary" onClick={onRestart}>
          {restartLabel}
        </button>
        {onRepeatWrong && wrong > 0 && (
          <button type="button" className="btn" onClick={onRepeatWrong}>
            Круг ошибок ({wrong})
          </button>
        )}
        <button type="button" className="btn btn--ghost" onClick={onExit}>
          {exitLabel}
        </button>
      </div>

      <section className="review">
        <div className="review__head">
          <h3>Разбор {wrong > 0 ? 'ошибок' : 'результата'}</h3>
          {wrong === 0 ? (
            <span className="chip chip--success">Ошибок нет</span>
          ) : (
            <span className="chip chip--danger">
              {wrong} {plural(wrong, ['ошибка', 'ошибки', 'ошибок'])}
            </span>
          )}
        </div>

        {reviewed.length === 0 && (
          <div className="card card--tight muted small">
            Все ответы верные — здесь появятся вопросы, в которых будут ошибки.
          </div>
        )}

        {reviewed.slice(0, REVIEW_LIMIT).map(({ question, chosen }) => (
          <QuestionReview key={`review-${question.id}`} question={question} chosen={chosen} />
        ))}

        {reviewed.length > REVIEW_LIMIT && (
          <p className="muted small">
            Показаны первые {REVIEW_LIMIT} из {reviewed.length} ошибок. Полный разбор доступен в режиме
            «Работа над ошибками».
          </p>
        )}
      </section>
    </div>
  );
}
