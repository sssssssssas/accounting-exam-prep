import { useId } from 'react';
import type { NumericQuestion } from '../types/accounting';

interface NumericInputProps {
  question: NumericQuestion;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}

export function NumericInput({
  question,
  value,
  disabled = false,
  onChange,
  onSubmit,
}: NumericInputProps) {
  const inputId = useId();
  const hintId = useId();
  const unitLabel = question.unit ?? '₪';

  return (
    <div className="numeric-field">
      <label htmlFor={inputId} className="numeric-label">
        {question.inputLabel ?? 'התוצאה שלך'}
      </label>
      <div className="numeric-input-group">
        <input
          id={inputId}
          name={`numeric-${question.id}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          aria-describedby={hintId}
          value={value}
          placeholder="0"
          enterKeyHint="done"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && onSubmit) {
              e.preventDefault();
              onSubmit();
            }
          }}
        />
        <span className="numeric-unit" aria-hidden="true">
          {unitLabel}
        </span>
      </div>
      <span id={hintId} className="field-hint">
        אפשר להזין פסיקים או סימן מינוס{question.allowNegative ? ' (למשל -5,000 או (5,000))' : ''}. היחידה: {unitLabel}.
      </span>
    </div>
  );
}
