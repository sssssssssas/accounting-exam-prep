import { useEffect, useRef, useState } from 'react';
import { BidiText } from './components/BidiText';
import { ExamSimView } from './components/ExamSimView';
import { Header, type ActiveRoute } from './components/Header';
import { HomeView } from './components/HomeView';
import { MistakesView } from './components/MistakesView';
import { TopicView } from './components/TopicView';
import type { ExamHistoryItem, ProgressState, TopicId } from './types/accounting';
import {
  appendExamResult,
  createEmptyProgress,
  loadProgress,
  recordQuestionAttempt,
  saveProgress,
  toggleBookmark,
} from './utils/storage';

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>({ view: 'home' });
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const resetDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  function navigate(next: ActiveRoute) {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleAttempt(
    questionId: string,
    isCorrect: boolean,
    clearMistakeOnCorrect = false
  ) {
    setProgress((prev) =>
      recordQuestionAttempt(prev, questionId, isCorrect, { clearMistakeOnCorrect })
    );
  }

  function handleToggleBookmark(questionId: string) {
    setProgress((prev) => toggleBookmark(prev, questionId));
  }

  function handleFinishExam(
    item: ExamHistoryItem,
    results: { questionId: string; isCorrect: boolean }[]
  ) {
    setProgress((prev) => {
      let next = appendExamResult(prev, item);
      for (const r of results) {
        next = recordQuestionAttempt(next, r.questionId, r.isCorrect, {
          clearMistakeOnCorrect: false,
        });
      }
      return next;
    });
  }

  function handleResetProgress() {
    setProgress(createEmptyProgress());
    resetDialogRef.current?.close();
  }

  return (
    <>
      <Header
        route={route}
        mistakesCount={progress.mistakes.length}
        onNavigate={navigate}
      />

      <main id="main-content" className="main-container">
        {route.view === 'home' && (
          <HomeView
            progress={progress}
            onOpenTopic={(topicId: TopicId, tab) =>
              navigate({ view: 'topic', topicId, tab })
            }
            onOpenExam={() => navigate({ view: 'exam' })}
            onOpenMistakes={() => navigate({ view: 'mistakes' })}
          />
        )}

        {route.view === 'topic' && (
          <TopicView
            key={`${route.topicId}-${route.tab ?? 'summary'}`}
            topicId={route.topicId as TopicId}
            initialTab={route.tab}
            progress={progress}
            onBack={() => navigate({ view: 'home' })}
            onAttempt={(qId, ok) => handleAttempt(qId, ok, false)}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {route.view === 'exam' && (
          <ExamSimView
            progress={progress}
            onFinishExam={handleFinishExam}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {route.view === 'mistakes' && (
          <MistakesView
            progress={progress}
            onAttempt={handleAttempt}
            onToggleBookmark={handleToggleBookmark}
            onGoHome={() => navigate({ view: 'home' })}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>
            <BidiText text="ההתקדמות נשמרת אוטומטית בדפדפן זה (localStorage)." />
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => resetDialogRef.current?.showModal()}
          >
            איפוס התקדמות
          </button>
        </div>
      </footer>

      <dialog
        ref={resetDialogRef}
        className="confirm-dialog"
        aria-labelledby="reset-dialog-title"
      >
        <h2 id="reset-dialog-title">לאפס את כל ההתקדמות?</h2>
        <p>פעולה זו תמחק את השאלות שנענו, תור הטעויות, הסימונים והיסטוריית הסימולציות בדפדפן זה.</p>
        <div className="dialog-actions">
          <button
            type="button"
            className="btn"
            onClick={() => resetDialogRef.current?.close()}
          >
            ביטול
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleResetProgress}
          >
            כן, אפס הכול
          </button>
        </div>
      </dialog>
    </>
  );
}
