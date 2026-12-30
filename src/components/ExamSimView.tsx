import { Clock, Flag, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTopicById, QUESTIONS, TOPICS } from '../data';
import type {
  Difficulty,
  ExamHistoryItem,
  GradeResult,
  ProgressState,
  Question,
  TopicId,
  UserAnswer,
} from '../types/accounting';
import { DIFFICULTY_LABELS, QUESTION_KIND_LABELS } from '../types/accounting';
import { gradeQuestion, isAnswerReady } from '../utils/grading';
import { BidiText } from './BidiText';
import { ExplanationPanel } from './ExplanationPanel';
import { QuestionCard } from './QuestionCard';

interface ExamSimViewProps {
  progress: ProgressState;
  onFinishExam: (
    item: ExamHistoryItem,
    results: { questionId: string; isCorrect: boolean }[]
  ) => void;
  onToggleBookmark: (questionId: string) => void;
}

type ExamPhase = 'setup' | 'active' | 'results';

interface ExamSession {
  questions: Question[];
  answers: Record<string, UserAnswer>;
  flagged: string[];
  currentIdx: number;
  totalMinutes: number; // 0 = untimed
  startedAt: number;
  endsAt: number | null;
}

interface CompletedExam {
  questions: Question[];
  answers: Record<string, UserAnswer>;
  results: Record<string, GradeResult>;
  correctCount: number;
  durationSec: number;
  scorePct: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamSimView({ progress, onFinishExam, onToggleBookmark }: ExamSimViewProps) {
  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [selectedTopics, setSelectedTopics] = useState<TopicId[]>(TOPICS.map((t) => t.id));
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [questionCount, setQuestionCount] = useState(20);
  const [minutes, setMinutes] = useState(30);
  const [setupError, setSetupError] = useState('');

  const [session, setSession] = useState<ExamSession | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [completed, setCompleted] = useState<CompletedExam | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  const confirmDialogRef = useRef<HTMLDialogElement>(null);

  const pool = useMemo(() => {
    return QUESTIONS.filter((q) => {
      if (!selectedTopics.includes(q.topicId)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [selectedTopics, difficulty]);

  const submitExam = useCallback(
    (activeSession: ExamSession) => {
      const results: Record<string, GradeResult> = {};
      const perQuestion: { questionId: string; isCorrect: boolean }[] = [];
      let correctCount = 0;

      for (const q of activeSession.questions) {
        const res = gradeQuestion(q, activeSession.answers[q.id]);
        results[q.id] = res;
        perQuestion.push({ questionId: q.id, isCorrect: res.isCorrect });
        if (res.isCorrect) correctCount += 1;
      }

      const durationSec = Math.max(1, Math.round((Date.now() - activeSession.startedAt) / 1000));
      const scorePct =
        activeSession.questions.length > 0
          ? Math.round((correctCount / activeSession.questions.length) * 100)
          : 0;

      setCompleted({
        questions: activeSession.questions,
        answers: activeSession.answers,
        results,
        correctCount,
        durationSec,
        scorePct,
      });
      setReviewFilter(correctCount === activeSession.questions.length ? 'all' : 'wrong');
      setPhase('results');
      onFinishExam(
        {
          date: Date.now(),
          scorePct,
          correct: correctCount,
          total: activeSession.questions.length,
          durationSec,
        },
        perQuestion
      );
    },
    [onFinishExam]
  );

  // Countdown timer
  useEffect(() => {
    if (phase !== 'active' || !session || session.endsAt === null) return;
    const tick = () => {
      const left = Math.ceil((session.endsAt! - Date.now()) / 1000);
      if (left <= 0) {
        setSecondsLeft(0);
        submitExam(session);
      } else {
        setSecondsLeft(left);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase, session, submitExam]);

  function startExam() {
    if (pool.length === 0) {
      setSetupError('בחר לפחות נושא אחד כדי להרכיב סימולציה.');
      return;
    }
    setSetupError('');
    const count = Math.min(questionCount, pool.length);
    const chosen = shuffle(pool).slice(0, count);
    const now = Date.now();
    const endsAt = minutes > 0 ? now + minutes * 60 * 1000 : null;
    const nextSession: ExamSession = {
      questions: chosen,
      answers: {},
      flagged: [],
      currentIdx: 0,
      totalMinutes: minutes,
      startedAt: now,
      endsAt,
    };
    setSession(nextSession);
    setSecondsLeft(minutes * 60);
    setPhase('active');
  }

  function handleToggleTopic(topicId: TopicId) {
    setSelectedTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  }

  function handleRequestSubmit() {
    if (!session) return;
    const unanswered = session.questions.filter(
      (q) => !isAnswerReady(q, session.answers[q.id])
    ).length;
    if (unanswered > 0 && confirmDialogRef.current) {
      confirmDialogRef.current.showModal();
    } else {
      submitExam(session);
    }
  }

  if (phase === 'setup') {
    const effectiveCount = Math.min(questionCount, pool.length);
    return (
      <div>
        <h1>סימולציית מבחן מותאמת אישית</h1>
        <p className="hero-desc" style={{ marginBlockEnd: '1.15rem' }}>
          ברירת המחדל היא 20 שאלות מעורבות ב-30 דקות. אפשר להתאים את אורך המבחן, הזמן, הנושאים ורמת הקושי.
          בזמן המבחן אין גילוי תשובות — בסיום תקבל ציון, פירוט לפי נושא והסברים מלאים.
        </p>

        <section className="summary-card">
          <div className="exam-setup-grid">
            <div className="field-group">
              <label htmlFor="exam-count" className="numeric-label">
                מספר שאלות (זמינות: {pool.length})
              </label>
              <select
                id="exam-count"
                className="journal-select"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
              >
                {[10, 15, 20, 30, 40, QUESTIONS.length].map((n) => (
                  <option key={n} value={n}>
                    {n === QUESTIONS.length ? `כל השאלות הזמינות (${QUESTIONS.length})` : `${n} שאלות`}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="exam-minutes" className="numeric-label">
                הגבלת זמן
              </label>
              <select
                id="exam-minutes"
                className="journal-select"
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
              >
                <option value={15}>15 דקות</option>
                <option value={20}>20 דקות</option>
                <option value={30}>30 דקות (מומלץ)</option>
                <option value={45}>45 דקות</option>
                <option value={60}>60 דקות</option>
                <option value={0}>ללא טיימר</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="exam-diff" className="numeric-label">
                רמת קושי
              </label>
              <select
                id="exam-diff"
                className="journal-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'all' | Difficulty)}
              >
                <option value="all">כל הרמות (בסיס, תרגול, רמת מבחן)</option>
                <option value="basic">{DIFFICULTY_LABELS.basic}</option>
                <option value="practice">{DIFFICULTY_LABELS.practice}</option>
                <option value="exam">{DIFFICULTY_LABELS.exam}</option>
              </select>
            </div>
          </div>

          <fieldset style={{ border: 'none', padding: 0, margin: '0 0 1rem' }}>
            <legend className="numeric-label" style={{ marginBlockEnd: '0.4rem' }}>
              בחירת נושאים למבחן
            </legend>
            <div className="q-actions-group" style={{ marginBlockEnd: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSelectedTopics(TOPICS.map((t) => t.id))}
              >
                סמן הכול
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setSelectedTopics([])}
              >
                נקה בחירה
              </button>
            </div>
            <div className="topic-checks">
              {TOPICS.map((t) => (
                <label key={t.id} className="check-tile">
                  <input
                    type="checkbox"
                    checked={selectedTopics.includes(t.id)}
                    onChange={() => handleToggleTopic(t.id)}
                  />
                  <span>
                    {t.order}. {t.shortTitle}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {setupError && (
            <p role="alert" style={{ color: 'var(--error)', fontWeight: 600 }}>
              {setupError}
            </p>
          )}

          <div className="summary-cta" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span className="topic-source-tag">
              {effectiveCount > 0
                ? `יוגרלו ${effectiveCount} שאלות ${minutes > 0 ? `במשך ${minutes} דקות` : 'ללא הגבלת זמן'}.`
                : 'אין שאלות מתאימות לסינון שנבחר.'}
            </span>
            <button type="button" className="btn btn-primary" onClick={startExam}>
              <Play size={17} aria-hidden="true" />
              <span>התחל סימולציה</span>
            </button>
          </div>
        </section>

        {progress.examHistory.length > 0 && (
          <section className="summary-card" style={{ marginBlockStart: '1rem' }}>
            <h2>היסטוריית סימולציות אחרונות</h2>
            <div className="table-wrapper">
              <table className="journal-table">
                <thead>
                  <tr>
                    <th scope="col">תאריך</th>
                    <th scope="col" className="col-amount">ציון</th>
                    <th scope="col" className="col-amount">נכונות</th>
                    <th scope="col" className="col-amount">זמן</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.examHistory.slice(0, 5).map((item, idx) => (
                    <tr key={`${item.date}-${idx}`}>
                      <td>{new Date(item.date).toLocaleDateString('he-IL')}</td>
                      <td className="col-amount">
                        <strong className="num-ltr">{item.scorePct}%</strong>
                      </td>
                      <td className="col-amount">
                        <span className="num-ltr">{item.correct}/{item.total}</span>
                      </td>
                      <td className="col-amount">
                        <span className="num-ltr">{formatTimer(item.durationSec)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  if (phase === 'active' && session) {
    const activeQ = session.questions[session.currentIdx];
    const unansweredCount = session.questions.filter(
      (q) => !isAnswerReady(q, session.answers[q.id])
    ).length;
    const isFlagged = session.flagged.includes(activeQ.id);
    const topicTitle = getTopicById(activeQ.topicId)?.shortTitle;

    return (
      <div>
        <div className="exam-bar">
          <div className="q-actions-group">
            {session.endsAt !== null && (
              <span
                className={`timer-pill${secondsLeft <= 120 ? ' low' : ''}`}
                aria-label={`זמן שנותר: ${formatTimer(secondsLeft)}`}
              >
                <Clock size={16} aria-hidden="true" />
                <span className="num-ltr">{formatTimer(secondsLeft)}</span>
              </span>
            )}
            <span className="topic-source-tag">
              נענו <strong className="num-ltr">{session.questions.length - unansweredCount}/{session.questions.length}</strong>
            </span>
          </div>

          <div className="q-actions-group">
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={isFlagged}
              onClick={() =>
                setSession((prev) => {
                  if (!prev) return prev;
                  const exists = prev.flagged.includes(activeQ.id);
                  return {
                    ...prev,
                    flagged: exists
                      ? prev.flagged.filter((id) => id !== activeQ.id)
                      : [...prev.flagged, activeQ.id],
                  };
                })
              }
            >
              <Flag size={15} fill={isFlagged ? 'currentColor' : 'none'} aria-hidden="true" />
              <span>{isFlagged ? 'מסומן לבדיקה' : 'סמן לבדיקה'}</span>
            </button>

            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleRequestSubmit}
            >
              סיום והגשה
            </button>
          </div>
        </div>

        <div className="q-strip" role="group" aria-label="ניווט בין שאלות המבחן">
          {session.questions.map((q, idx) => {
            const answered = isAnswerReady(q, session.answers[q.id]);
            const flagged = session.flagged.includes(q.id);
            return (
              <button
                key={q.id}
                type="button"
                className={`q-dot${answered ? ' answered' : ''}${flagged ? ' flagged' : ''}`}
                aria-current={idx === session.currentIdx ? 'true' : undefined}
                aria-label={`שאלה ${idx + 1}${answered ? ' (נענתה)' : ' (לא נענתה)'}${flagged ? ' (מסומנת)' : ''}`}
                onClick={() => setSession((prev) => (prev ? { ...prev, currentIdx: idx } : prev))}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <QuestionCard
          question={activeQ}
          topicLabel={topicTitle}
          questionNumber={session.currentIdx + 1}
          totalInSet={session.questions.length}
          answer={session.answers[activeQ.id]}
          isBookmarked={progress.bookmarks.includes(activeQ.id)}
          examMode
          onAnswerChange={(ans) =>
            setSession((prev) =>
              prev ? { ...prev, answers: { ...prev.answers, [activeQ.id]: ans } } : prev
            )
          }
          onToggleBookmark={() => onToggleBookmark(activeQ.id)}
          hasPrev={session.currentIdx > 0}
          hasNext={session.currentIdx < session.questions.length - 1}
          onPrev={() =>
            setSession((prev) => (prev ? { ...prev, currentIdx: Math.max(0, prev.currentIdx - 1) } : prev))
          }
          onNext={() =>
            setSession((prev) =>
              prev
                ? { ...prev, currentIdx: Math.min(prev.questions.length - 1, prev.currentIdx + 1) }
                : prev
            )
          }
        />

        <dialog
          ref={confirmDialogRef}
          className="confirm-dialog"
          aria-labelledby="submit-exam-title"
        >
          <h2 id="submit-exam-title">להגיש את הסימולציה?</h2>
          <p>
            נשארו <strong className="num-ltr">{unansweredCount}</strong> שאלות ללא תשובה. שאלות ללא תשובה ייספרו כשגויות ויתווספו לתור החזרה על טעויות.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="btn"
              onClick={() => confirmDialogRef.current?.close()}
            >
              חזרה למבחן
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                confirmDialogRef.current?.close();
                submitExam(session);
              }}
            >
              הגש עכשיו
            </button>
          </div>
        </dialog>
      </div>
    );
  }

  // Results phase
  if (!completed) return null;

  const topicBreakdown = TOPICS.map((t) => {
    const qs = completed.questions.filter((q) => q.topicId === t.id);
    if (qs.length === 0) return null;
    const correct = qs.filter((q) => completed.results[q.id]?.isCorrect).length;
    return { topic: t, total: qs.length, correct, pct: Math.round((correct / qs.length) * 100) };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  const reviewQuestions =
    reviewFilter === 'wrong'
      ? completed.questions.filter((q) => !completed.results[q.id]?.isCorrect)
      : completed.questions;

  return (
    <div className="summary-panel">
      <div className="hero-top">
        <div>
          <h1>תוצאות הסימולציה</h1>
          <p className="hero-desc">
            הטעויות נוספו אוטומטית לתור &quot;חזרה על טעויות&quot; כדי שתוכל לסגור פערים ממוקד.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setPhase('setup')}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>סימולציה חדשה</span>
        </button>
      </div>

      <div className="stats-strip">
        <div className="stat-item">
          <span className="stat-label">ציון סופי</span>
          <span className="stat-value">
            <span className="num-ltr">{completed.scorePct}%</span>
          </span>
          <div className="stat-sub">
            <span className="num-ltr">{completed.correctCount}/{completed.questions.length}</span> תשובות נכונות
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-label">זמן ביצוע</span>
          <span className="stat-value">
            <span className="num-ltr">{formatTimer(completed.durationSec)}</span>
          </span>
          <div className="stat-sub">
            ממוצע לשאלה: <span className="num-ltr">{Math.round(completed.durationSec / Math.max(1, completed.questions.length))}</span> שנ׳
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-label">נוספו לחזרה</span>
          <span className="stat-value">
            <span className="num-ltr">{completed.questions.length - completed.correctCount}</span>
          </span>
          <div className="stat-sub">שאלות לתרגול נוסף</div>
        </div>
      </div>

      <section className="summary-card">
        <h2>פירוט לפי נושא</h2>
        <div className="breakdown-list">
          {topicBreakdown.map((item) => (
            <div key={item.topic.id} className="breakdown-row">
              <strong>{item.topic.shortTitle}</strong>
              <div className="breakdown-bar-bg">
                <div
                  className={`breakdown-bar-fill${item.pct >= 80 ? ' high' : item.pct < 55 ? ' low' : ''}`}
                  style={{ inlineSize: `${item.pct}%` }}
                />
              </div>
              <span className="num-ltr">
                {item.correct}/{item.total} ({item.pct}%)
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="filter-bar">
          <h2 style={{ margin: 0 }}>סקירת שאלות והסברים</h2>
          <div className="pill-group" role="group" aria-label="סינון סקירת מבחן">
            <button
              type="button"
              className="pill-btn"
              aria-pressed={reviewFilter === 'wrong'}
              onClick={() => setReviewFilter('wrong')}
            >
              טעויות בלבד ({completed.questions.length - completed.correctCount})
            </button>
            <button
              type="button"
              className="pill-btn"
              aria-pressed={reviewFilter === 'all'}
              onClick={() => setReviewFilter('all')}
            >
              הכול ({completed.questions.length})
            </button>
          </div>
        </div>

        <div className="summary-panel">
          {reviewQuestions.map((q) => {
            const res = completed.results[q.id];
            const topicLabel = getTopicById(q.topicId)?.shortTitle;
            return (
              <article key={q.id} className={`review-card ${res.isCorrect ? 'correct' : 'wrong'}`}>
                <div className="q-tags">
                  <span className="badge">{topicLabel}</span>
                  <span className={`badge diff-${q.difficulty}`}>{DIFFICULTY_LABELS[q.difficulty]}</span>
                  <span className="badge">{QUESTION_KIND_LABELS[q.kind]}</span>
                </div>
                <p style={{ margin: 0, fontWeight: 600 }}>
                  <BidiText text={q.prompt} />
                </p>
                <ExplanationPanel question={q} result={res} />
              </article>
            );
          })}
          {reviewQuestions.length === 0 && (
            <div className="empty-state">
              <h2>מושלם! אין טעויות בסימולציה הזו</h2>
              <p>ענית נכון על כל השאלות. אפשר ללחוץ על &quot;הכול&quot; כדי לעבור על הפתרונות.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
