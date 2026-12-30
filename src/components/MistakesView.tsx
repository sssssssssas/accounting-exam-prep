import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getTopicById, QUESTIONS, TOPICS } from '../data';
import type { GradeResult, ProgressState, TopicId, UserAnswer } from '../types/accounting';
import { gradeQuestion } from '../utils/grading';
import { QuestionCard } from './QuestionCard';

interface MistakesViewProps {
  progress: ProgressState;
  onAttempt: (questionId: string, isCorrect: boolean, clearMistakeOnCorrect: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
  onGoHome: () => void;
}

export function MistakesView({
  progress,
  onAttempt,
  onToggleBookmark,
  onGoHome,
}: MistakesViewProps) {
  const [queueMode, setQueueMode] = useState<'mistakes' | 'bookmarks'>('mistakes');
  const [topicFilter, setTopicFilter] = useState<'all' | TopicId>('all');
  const [currentId, setCurrentId] = useState<string>('');
  const [draftAnswers, setDraftAnswers] = useState<Record<string, UserAnswer>>({});
  const [results, setResults] = useState<Record<string, GradeResult>>({});
  const [clearedIds, setClearedIds] = useState<string[]>([]);

  const activeList = useMemo(() => {
    const sourceIds = queueMode === 'mistakes' ? progress.mistakes : progress.bookmarks;
    return QUESTIONS.filter((q) => {
      if (!sourceIds.includes(q.id) && !results[q.id]) return false;
      if (topicFilter !== 'all' && q.topicId !== topicFilter) return false;
      return sourceIds.includes(q.id) || (results[q.id] && clearedIds.includes(q.id));
    });
  }, [queueMode, progress.mistakes, progress.bookmarks, topicFilter, results, clearedIds]);

  const currentIdx = Math.max(
    0,
    activeList.findIndex((q) => q.id === currentId)
  );
  const activeQuestion = activeList[currentIdx] ?? activeList[0];

  function switchMode(mode: 'mistakes' | 'bookmarks') {
    setQueueMode(mode);
    setResults({});
    setDraftAnswers({});
    setClearedIds([]);
    setCurrentId('');
  }

  function handleCheck() {
    if (!activeQuestion) return;
    const res = gradeQuestion(activeQuestion, draftAnswers[activeQuestion.id]);
    setResults((prev) => ({ ...prev, [activeQuestion.id]: res }));
    if (res.isCorrect && queueMode === 'mistakes') {
      setClearedIds((prev) => (prev.includes(activeQuestion.id) ? prev : [...prev, activeQuestion.id]));
    }
    onAttempt(activeQuestion.id, res.isCorrect, queueMode === 'mistakes');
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
      <h1>חזרה על טעויות וסימונים</h1>
      <p className="hero-desc" style={{ marginBlockEnd: '1rem' }}>
        כל שאלה שטעית בה נשמרת כאן עד שתפתור אותה נכון. פתרון נכון מסיר אותה אוטומטית מתור הטעויות.
      </p>

      <div className="filter-bar">
        <div className="pill-group" role="group" aria-label="סוג רשימה">
          <button
            type="button"
            className="pill-btn"
            aria-pressed={queueMode === 'mistakes'}
            onClick={() => switchMode('mistakes')}
          >
            טעויות לתרגול ({progress.mistakes.length})
          </button>
          <button
            type="button"
            className="pill-btn"
            aria-pressed={queueMode === 'bookmarks'}
            onClick={() => switchMode('bookmarks')}
          >
            שאלות שסימנתי ({progress.bookmarks.length})
          </button>
        </div>

        <div>
          <label htmlFor="mistake-topic-filter" className="visually-hidden">
            סינון לפי נושא
          </label>
          <select
            id="mistake-topic-filter"
            className="journal-select"
            style={{ minBlockSize: '40px' }}
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value as 'all' | TopicId);
              setCurrentId('');
            }}
          >
            <option value="all">כל הנושאים</option>
            {TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.order}. {t.shortTitle}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!activeQuestion ? (
        <div className="empty-state">
          <CheckCircle2 size={38} color="var(--success)" aria-hidden="true" />
          <h2>
            {queueMode === 'mistakes'
              ? 'אין כרגע טעויות בתור!'
              : 'עוד לא סימנת שאלות לחזרה'}
          </h2>
          <p>
            {queueMode === 'mistakes'
              ? 'כל הכבוד — כל השאלות שתטעה בהן בתרגול או בסימולציית המבחן יופיעו כאן אוטומטית.'
              : 'לחץ על סמל הסימנייה בכל שאלה כדי לשמור אותה לרשימת החזרה הממוקדת שלך.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoHome}>
            מעבר לנושאים
          </button>
        </div>
      ) : (
        <div>
          <div className="q-strip" role="group" aria-label="בחירת שאלה בתור החזרה">
            {activeList.map((q, idx) => {
              const res = results[q.id];
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`q-dot${res ? (res.isCorrect ? ' correct' : ' wrong') : ''}`}
                  aria-current={q.id === activeQuestion.id ? 'true' : undefined}
                  aria-label={`שאלה ${idx + 1}`}
                  onClick={() => setCurrentId(q.id)}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <QuestionCard
            question={activeQuestion}
            topicLabel={getTopicById(activeQuestion.topicId)?.shortTitle}
            questionNumber={currentIdx + 1}
            totalInSet={activeList.length}
            answer={draftAnswers[activeQuestion.id]}
            result={results[activeQuestion.id] ?? null}
            clearedMistake={clearedIds.includes(activeQuestion.id)}
            isBookmarked={progress.bookmarks.includes(activeQuestion.id)}
            onAnswerChange={(ans) =>
              setDraftAnswers((prev) => ({ ...prev, [activeQuestion.id]: ans }))
            }
            onCheck={handleCheck}
            onRetry={handleRetry}
            onToggleBookmark={() => onToggleBookmark(activeQuestion.id)}
            hasPrev={currentIdx > 0}
            hasNext={currentIdx < activeList.length - 1}
            onPrev={() => setCurrentId(activeList[currentIdx - 1].id)}
            onNext={() => setCurrentId(activeList[currentIdx + 1].id)}
          />
        </div>
      )}
    </div>
  );
}
