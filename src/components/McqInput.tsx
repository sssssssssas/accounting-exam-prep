import type { McqQuestion } from '../types/accounting';
import { BidiText } from './BidiText';

const HEBREW_LETTERS = ['א׳', 'ב׳', 'ג׳', 'ד׳'] as const;

interface McqInputProps {
  question: McqQuestion;
  selectedIndex: number | null;
  disabled?: boolean;
  revealCorrect?: boolean;
  onChange: (index: number) => void;
}

export function McqInput({
  question,
  selectedIndex,
  disabled = false,
  revealCorrect = false,
  onChange,
}: McqInputProps) {
  return (
    <fieldset className="mcq-fieldset">
      <legend className="visually-hidden">בחר תשובה אחת מתוך ארבע אפשרויות</legend>
      {question.options.map((option, idx) => {
        const isSelected = selectedIndex === idx;
        const isCorrectOption = idx === question.correctIndex;
        let stateClass = '';
        if (revealCorrect) {
          if (isCorrectOption) stateClass = 'correct-choice';
          else if (isSelected && !isCorrectOption) stateClass = 'wrong-choice';
        } else if (isSelected) {
          stateClass = 'selected';
        }

        return (
          <button
            key={`${question.id}-opt-${idx}`}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            className={`mcq-option ${stateClass}`}
            onClick={() => onChange(idx)}
          >
            <span className="mcq-letter" aria-hidden="true">
              {HEBREW_LETTERS[idx]}
            </span>
            <span>
              <BidiText text={option} />
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
