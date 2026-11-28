import type { ReactNode } from 'react';
import { imageUrl, questionNumberLabel, themeTitle } from '../data';
import type { Question } from '../types';

export const ANSWER_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

type Props = {
  question: Question;
  selected?: number | null;
  correctIndex?: number | null;
  revealed?: boolean;
  disabled?: boolean;
  onSelect?: (index: number) => void;
  label?: string;
  headerRight?: ReactNode;
  showTopics?: boolean;
};

export default function QuestionCard({
  question,
  selected = null,
  correctIndex = null,
  revealed = false,
  disabled = false,
  onSelect,
  label,
  headerRight,
  showTopics = true,
}: Props) {
  const image = imageUrl(question);
  const topics = showTopics ? question.topics.slice(0, 2) : [];

  return (
    <article className="question">
      <div className="question__meta">
        <span className="chip chip--accent">{label ?? questionNumberLabel(question)}</span>
        <span className="row" style={{ gap: 6 }}>
          {topics.map((slug) => (
            <span className="chip" key={slug}>
              {themeTitle(slug)}
            </span>
          ))}
          {headerRight}
        </span>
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

      <div className="answers">
        {question.answers.map((answer, index) => {
          const isSelected = selected === index;
          const showCorrect = revealed && correctIndex === index;
          const showWrong = revealed && isSelected && correctIndex !== index;
          const isDim = revealed && !showCorrect && !showWrong;
          const classes = ['answer'];
          if (isSelected && !revealed) classes.push('is-selected');
          if (showCorrect) classes.push('is-correct');
          if (showWrong) classes.push('is-wrong');
          if (isDim) classes.push('is-dim');

          return (
            <button
              key={`${question.id}-${index}`}
              type="button"
              className={classes.join(' ')}
              onClick={() => onSelect?.(index)}
              disabled={disabled || !onSelect}
              aria-pressed={isSelected}
            >
              <span className="answer__key">{ANSWER_LETTERS[index] ?? index + 1}</span>
              <span className="answer__text">{answer}</span>
              {showCorrect && <span className="answer__mark">✓</span>}
              {showWrong && <span className="answer__mark">✕</span>}
            </button>
          );
        })}
      </div>
    </article>
  );
}
