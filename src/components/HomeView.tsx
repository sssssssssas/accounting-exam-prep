import { ArrowLeft, Check, ClipboardCheck, RotateCcw } from 'lucide-react';
import { getQuestionsByTopic, QUESTIONS, TOPICS } from '../data';
import type { ProgressState, TopicId } from '../types/accounting';
import { BidiText } from './BidiText';

interface HomeViewProps {
  progress: ProgressState;
  onOpenTopic: (topicId: TopicId, tab: 'summary' | 'practice') => void;
  onOpenExam: () => void;
  onOpenMistakes: () => void;
}

export function HomeView({
  progress,
  onOpenTopic,
  onOpenExam,
  onOpenMistakes,
}: HomeViewProps) {
  const totalQuestions = QUESTIONS.length;
  const answeredEntries = Object.values(progress.answered);
  const masteredCount = QUESTIONS.filter((q) => progress.answered[q.id]?.isCorrect).length;
  const attemptedCount = answeredEntries.length;
  const accuracyPct =
    attemptedCount === 0
      ? null
      : Math.round((answeredEntries.filter((a) => a.isCorrect).length / attemptedCount) * 100);

  return (
    <div>
      <section className="hero-band">
        <div className="hero-top">
          <div>
            <h1>הכנה למבחן במבוא לחשבונאות</h1>
            <p className="hero-desc">
              תקציר ממוקד לכל נושא, שאלות קצרות בסגנון חוברות התרגילים (אמריקאי, חישוב ופקודות יומן),
              סימולציית מבחן מותאמת אישית ומעקב טעויות אוטומטי.
            </p>
          </div>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onOpenExam}>
              <ClipboardCheck size={18} aria-hidden="true" />
              <span>התחל סימולציית מבחן</span>
            </button>
            <button type="button" className="btn" onClick={onOpenMistakes}>
              <RotateCcw size={17} aria-hidden="true" />
              <span>תרגול טעויות ({progress.mistakes.length})</span>
            </button>
          </div>
        </div>

        <div className="stats-strip" role="region" aria-label="סיכום התקדמות">
          <div className="stat-item">
            <span className="stat-label">שליטה בשאלות</span>
            <span className="stat-value">
              <span className="num-ltr">{masteredCount}/{totalQuestions}</span>
            </span>
            <div className="stat-sub">
              <bdi dir="ltr" className="num-ltr">
                {totalQuestions > 0 ? Math.round((masteredCount / totalQuestions) * 100) : 0}%
              </bdi>{' '}
              הושלמו נכון
            </div>
          </div>

          <div className="stat-item">
            <span className="stat-label">דיוק כללי</span>
            <span className="stat-value">
              <bdi dir="ltr" className="num-ltr">{accuracyPct !== null ? `${accuracyPct}%` : '—'}</bdi>
            </span>
            <div className="stat-sub">
              {attemptedCount === 0
                ? 'עוד לא פתרת שאלות'
                : `מתוך ${attemptedCount} שאלות שנענו`}
            </div>
          </div>

          <div className="stat-item">
            <span className="stat-label">בתור החזרה על טעויות</span>
            <span className="stat-value">
              <span className="num-ltr">{progress.mistakes.length}</span>
            </span>
            <div className="stat-sub">
              {progress.examHistory.length > 0 ? (
                <>
                  סימולציה אחרונה:{' '}
                  <bdi dir="ltr" className="num-ltr">
                    {progress.examHistory[0].scorePct}%
                  </bdi>
                </>
              ) : (
                'שאלות שטעית בהן מתווספות אוטומטית'
              )}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-heading">
          <h2>נושאי הקורס</h2>
          <span className="topic-source-tag">לפי חוברות התרגילים ויחידות 1–8</span>
        </div>

        <ul className="topic-list" role="list">
          {TOPICS.map((topic) => {
            const qs = getQuestionsByTopic(topic.id);
            const topicMastered = qs.filter((q) => progress.answered[q.id]?.isCorrect).length;
            const pct = qs.length > 0 ? Math.round((topicMastered / qs.length) * 100) : 0;
            const isComplete = qs.length > 0 && topicMastered === qs.length;

            return (
              <li key={topic.id} className="topic-row">
                <span className={`topic-index${isComplete ? ' done' : ''}`} aria-hidden="true">
                  {isComplete ? <Check size={18} strokeWidth={2.5} /> : topic.order}
                </span>

                <div className="topic-meta">
                  <div className="topic-title-line">
                    <span className="topic-title">
                      <BidiText text={topic.title} />
                    </span>
                    <span className="topic-units">
                      <BidiText text={topic.sourceUnits} />
                    </span>
                  </div>
                  <p className="topic-subtitle">
                    <BidiText text={topic.subtitle} />
                  </p>
                  <div className="progress-row">
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`התקדמות בנושא ${topic.title}`}
                      aria-valuenow={topicMastered}
                      aria-valuemin={0}
                      aria-valuemax={qs.length}
                    >
                      <div
                        className={`progress-fill${isComplete ? ' complete' : ''}`}
                        style={{ inlineSize: `${pct}%` }}
                      />
                    </div>
                    <span className="progress-text">
                      <span className="num-ltr">{topicMastered}/{qs.length}</span> שאלות
                    </span>
                  </div>
                </div>

                <div className="topic-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onOpenTopic(topic.id, 'summary')}
                  >
                    תקציר
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => onOpenTopic(topic.id, 'practice')}
                  >
                    <span>תרגול</span>
                    <ArrowLeft size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
