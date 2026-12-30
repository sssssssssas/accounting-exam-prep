import { useMemo, useState } from 'react';
import type {
  Difficulty,
  GradeResult,
  ProgressState,
  Question,
  UserAnswer,
} from '../types/accounting';
import { DIFFICULTY_LABELS } from '../types/accounting';
import { gradeQuestion } from '../utils/grading';
import { QuestionCard } from './QuestionCard';

type DiffFilter = 'all' | Difficulty;

interface TopicPracticeViewProps {
  questions: Question[];
  progress: ProgressState;
  onAttempt: (questionId: string, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
}

export function TopicPracticeView({
  questions,
  progress,
  onAttempt,
  onToggleBookmark,
}: TopicPracticeViewProps) {
  const [difficulty, setDifficulty] = useState<DiffFilter>('all');
  const [currentId, setCurrentId] = useState<string>(questions[0]?.id ?? '');
  const [draftAnswers, setDraftAnswers] = useState<Record<string, UserAnswer>>({});
  const [results, setResults] = useState<Record<string, GradeResult>>({});

  const filtered = useMemo(() => {
    if (difficulty === 'all') return questions;
    return questions.filter((q) => q.difficulty === difficulty);
  }, [questions, difficulty]);

  const currentIdx = Math.max(
    0,
    filtered.findIndex((q) => q.id === currentId)
  );
  const activeQuestion = filtered[currentIdx] ?? filtered[0];

  function handleFilterChange(next: DiffFilter) {
    setDifficulty(next);
    const list = next === 'all' ? questions : questions.filter((q) => q.difficulty === next);
    if (list.length > 0 && !list.some((q) => q.id === currentId)) {
      setCurrentId(list[0].id);
    }
  }

  if (!activeQuestion) {
    return (
      <div className="empty-state">
        <h2>אין שאלות ברמה הזו</h2>
        <p>נסה לבחור סינון אחר או לחזור לכל השאלות בנושא.</p>
        <button type="button" className="btn btn-primary" onClick={() => handleFilterChange('all')}>
          הצג את כל השאלות
        </button>
      </div>
    );
  }

  const activeResult = results[activeQuestion.id] ?? null;

  function handleCheck() {
    if (!activeQuestion) return;
    const res = gradeQuestion(activeQuestion, draftAnswers[activeQuestion.id]);
    setResults((prev) => ({ ...prev, [activeQuestion.id]: res }));
    onAttempt(activeQuestion.id, res.isCorrect);
  }

  function handleRetry() {
    if (!activeQuestion) return;
    setResults((prev) => {
      const next = { ...prev };
      delete next[activeQuestion.id];
      return next;
    });
    setDraftAnswers((prev) => {
      const next = { ...prev };
      delete next[activeQuestion.id];
      return next;
    });
  }

  return (
    <div>
      <div className="filter-bar">
        <div className="pill-group" role="group" aria-label="סינון לפי רמת קושי">
          {(['all', 'basic', 'practice', 'exam'] as const).map((level) => {
            const count =
              level === 'all'
                ? questions.length
                : questions.filter((q) => q.difficulty === level).length;
            return (
              <button
                key={level}
                type="button"
                className="pill-btn"
                aria-pressed={difficulty === level}
                onClick={() => handleFilterChange(level)}
              >
                {level === 'all' ? 'הכול' : DIFFICULTY_LABELS[level]} ({count})
              </button>
            );
          })}
        </div>

        <span className="topic-source-tag">
          שאלה <span className="num-ltr">{currentIdx + 1}/{filtered.length}</span>
        </span>
      </div>

      <div className="q-strip" role="group" aria-label="בחירת שאלה">
        {filtered.map((q, idx) => {
          const sessionRes = results[q.id];
          const stored = progress.answered[q.id];
          const stateClass = sessionRes
            ? sessionRes.isCorrect
              ? 'correct'
              : 'wrong'
            : stored
              ? stored.isCorrect
                ? 'correct'
                : 'wrong'
              : '';
          const flagged = progress.bookmarks.includes(q.id);
          return (
            <button
              key={q.id}
              type="button"
              className={`q-dot ${stateClass}${flagged ? ' flagged' : ''}`}
              aria-current={q.id === activeQuestion.id ? 'true' : undefined}
              aria-label={`שאלה ${idx + 1}${stateClass === 'correct' ? ' (נכון)' : stateClass === 'wrong' ? ' (לתיקון)' : ''}`}
              onClick={() => setCurrentId(q.id)}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <QuestionCard
        question={activeQuestion}
        questionNumber={currentIdx + 1}
        totalInSet={filtered.length}
        answer={draftAnswers[activeQuestion.id]}
        result={activeResult}
        isBookmarked={progress.bookmarks.includes(activeQuestion.id)}
        onAnswerChange={(ans) =>
          setDraftAnswers((prev) => ({ ...prev, [activeQuestion.id]: ans }))
        }
        onCheck={handleCheck}
        onRetry={handleRetry}
        onToggleBookmark={() => onToggleBookmark(activeQuestion.id)}
        hasPrev={currentIdx > 0}
        hasNext={currentIdx < filtered.length - 1}
        onPrev={() => setCurrentId(filtered[currentIdx - 1].id)}
        onNext={() => setCurrentId(filtered[currentIdx + 1].id)}
      />
    </div>
  );
}
