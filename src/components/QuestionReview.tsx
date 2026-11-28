import type { ReactNode } from 'react';
import { imageUrl, questionNumberLabel } from '../data';
import type { Question } from '../types';
import { ANSWER_LETTERS } from './QuestionCard';

type Props = {
  question: Question;
  chosen: number | null;
  /** Подпись вместо «Без ответа» — для режимов, где ответ не выбирают (блиц). */
  statusLabel?: string;
  /** Дополнительная плашка под метаданными, например показанное утверждение. */
  note?: ReactNode;
};

export default function QuestionReview({ question, chosen, statusLabel, note }: Props) {
  const image = imageUrl(question);
  const skipped = chosen === null || chosen < 0;

  return (
    <div className="review__item">
      <div className="review__meta">
        <span className="chip chip--accent">{questionNumberLabel(question)}</span>
        {skipped ? (
          <span className="chip chip--danger">{statusLabel ?? 'Без ответа'}</span>
        ) : (
          <span className="chip chip--danger">Ваш ответ: {ANSWER_LETTERS[chosen] ?? chosen + 1}</span>
        )}
      </div>

      {note && <div className="review__note">{note}</div>}

      <p className="review__question">{question.text}</p>

      {image && (
        <img
          className="question__image"
          src={image}
          alt="Дорожная ситуация к вопросу"
          loading="lazy"
          decoding="async"
          style={{ marginBottom: 12 }}
        />
      )}

      <div className="review__answers">
        {question.answers.map((answer, index) => {
          const isCorrect = index === question.correct;
          const isChosenWrong = !isCorrect && index === chosen;
          const classes = ['review__answer'];
          if (isCorrect) classes.push('is-correct');
          if (isChosenWrong) classes.push('is-chosen-wrong');
          return (
            <div className={classes.join(' ')} key={`${question.id}-review-${index}`}>
              <span className="answer__key">{ANSWER_LETTERS[index] ?? index + 1}</span>
              <span>{answer}</span>
              {isCorrect && <span className="review__tag">верный ответ</span>}
              {isChosenWrong && <span className="review__tag">ваш выбор</span>}
            </div>
          );
        })}
      </div>

      {question.explanation && <div className="review__explanation">{question.explanation}</div>}
    </div>
  );
}
