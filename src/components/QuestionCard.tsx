import { Bookmark, Lightbulb, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { GradeResult, Question, UserAnswer } from '../types/accounting';
import { DIFFICULTY_LABELS, QUESTION_KIND_LABELS } from '../types/accounting';
import { createInitialJournalRows, isAnswerReady } from '../utils/grading';
import { BidiText } from './BidiText';
import { ExplanationPanel } from './ExplanationPanel';
import { JournalEntryBuilder } from './JournalEntryBuilder';
import { McqInput } from './McqInput';
import { NumericInput } from './NumericInput';

interface QuestionCardProps {
  question: Question;
  topicLabel?: string;
  questionNumber?: number;
  totalInSet?: number;
  answer: UserAnswer | undefined;
  result?: GradeResult | null;
  isBookmarked: boolean;
  clearedMistake?: boolean;
  examMode?: boolean;
  onAnswerChange: (answer: UserAnswer) => void;
  onCheck?: () => void;
  onRetry?: () => void;
  onToggleBookmark: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export function QuestionCard({
  question,
  topicLabel,
  questionNumber,
  totalInSet,
  answer,
  result = null,
  isBookmarked,
  clearedMistake = false,
  examMode = false,
  onAnswerChange,
  onCheck,
  onRetry,
  onToggleBookmark,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: QuestionCardProps) {
  const [hintForId, setHintForId] = useState<string | null>(null);
  const showHint = hintForId === question.id;

  // Ensure journal answer has initial blank rows
  const journalRows =
    question.kind === 'journal'
      ? answer?.kind === 'journal'
        ? answer.rows
        : createInitialJournalRows(question.minRows ?? 2)
      : [];

  const isLocked = !examMode && result !== null;
  const ready = isAnswerReady(question, answer);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!examMode && !isLocked && onCheck && ready) {
      onCheck();
    }
  }

  return (
    <article className="question-card" aria-label={`שאלה ${questionNumber ?? ''}`}>
      <div className="q-header">
        <div className="q-tags">
          {questionNumber !== undefined && totalInSet !== undefined && (
            <span className="badge">
              שאלה <span className="num-ltr">{questionNumber}/{totalInSet}</span>
            </span>
          )}
          {topicLabel && <span className="badge">{topicLabel}</span>}
          <span className={`badge diff-${question.difficulty}`}>
            {DIFFICULTY_LABELS[question.difficulty]}
          </span>
          <span className="badge">{QUESTION_KIND_LABELS[question.kind]}</span>
          <span className="topic-source-tag">
            <BidiText text={question.sourceTag} />
          </span>
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? 'הסר סימון מהשאלה' : 'סמן שאלה לחזרה'}
          onClick={onToggleBookmark}
        >
          <Bookmark size={17} fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <p className="q-prompt">
        <BidiText text={question.prompt} />
      </p>

      {question.hint && !examMode && showHint && (
        <div className="q-hint">
          <strong>רמז: </strong>
          <BidiText text={question.hint} />
        </div>
      )}

      <form onSubmit={handleFormSubmit}>
        {question.kind === 'mcq' && (
          <McqInput
            question={question}
            selectedIndex={answer?.kind === 'mcq' ? answer.selectedIndex : null}
            disabled={isLocked}
            revealCorrect={isLocked}
            onChange={(idx) => onAnswerChange({ kind: 'mcq', selectedIndex: idx })}
          />
        )}

        {question.kind === 'numeric' && (
          <NumericInput
            question={question}
            value={answer?.kind === 'numeric' ? answer.rawValue : ''}
            disabled={isLocked}
            onChange={(rawValue) => onAnswerChange({ kind: 'numeric', rawValue })}
            onSubmit={handleCheckShortcut}
          />
        )}

        {question.kind === 'journal' && (
          <JournalEntryBuilder
            question={question}
            rows={journalRows}
            disabled={isLocked}
            onChange={(nextRows) => onAnswerChange({ kind: 'journal', rows: nextRows })}
          />
        )}

        <div className="q-actions">
          <div className="q-actions-group">
            {!examMode && !isLocked && (
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!ready}
              >
                בדוק תשובה
              </button>
            )}

            {!examMode && isLocked && onRetry && (
              <button
                type="button"
                className="btn"
                onClick={onRetry}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>נסה שוב</span>
              </button>
            )}

            {!examMode && question.hint && !isLocked && (
              <button
                type="button"
                className="btn btn-ghost"
                aria-expanded={showHint}
                onClick={() => setHintForId((prev) => (prev === question.id ? null : question.id))}
              >
                <Lightbulb size={16} aria-hidden="true" />
                <span>{showHint ? 'הסתר רמז' : 'רמז'}</span>
              </button>
            )}
          </div>

          <div className="q-actions-group">
            {onPrev && (
              <button type="button" className="btn btn-sm" disabled={!hasPrev} onClick={onPrev}>
                הקודמת
              </button>
            )}
            {onNext && (
              <button
                type="button"
                className={`btn btn-sm${isLocked ? ' btn-primary' : ''}`}
                disabled={!hasNext}
                onClick={onNext}
              >
                הבאה
              </button>
            )}
          </div>
        </div>
      </form>

      {!examMode && result && (
        <ExplanationPanel
          question={question}
          result={result}
          clearedMistake={clearedMistake}
        />
      )}
    </article>
  );

  function handleCheckShortcut() {
    if (!examMode && !isLocked && onCheck && ready) {
      onCheck();
    }
  }
}
