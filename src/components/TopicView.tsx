import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { getQuestionsByTopic, getTopicById } from '../data';
import type { ProgressState, TopicId } from '../types/accounting';
import { BidiText } from './BidiText';
import { TopicPracticeView } from './TopicPracticeView';
import { TopicSummaryView } from './TopicSummaryView';

interface TopicViewProps {
  topicId: TopicId;
  initialTab?: 'summary' | 'practice';
  progress: ProgressState;
  onBack: () => void;
  onAttempt: (questionId: string, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
}

export function TopicView({
  topicId,
  initialTab = 'summary',
  progress,
  onBack,
  onAttempt,
  onToggleBookmark,
}: TopicViewProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'practice'>(initialTab);
  const summaryTabRef = useRef<HTMLButtonElement>(null);
  const practiceTabRef = useRef<HTMLButtonElement>(null);

  const topic = getTopicById(topicId);
  const questions = getQuestionsByTopic(topicId);

  if (!topic) {
    return (
      <div className="empty-state">
        <h2>הנושא לא נמצא</h2>
        <button type="button" className="btn btn-primary" onClick={onBack}>
          חזרה לנושאים
        </button>
      </div>
    );
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    // RTL: ArrowLeft moves forward (summary -> practice), ArrowRight moves back
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextTab = activeTab === 'summary' ? 'practice' : 'summary';
      setActiveTab(nextTab);
      (nextTab === 'summary' ? summaryTabRef : practiceTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab('summary');
      summaryTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveTab('practice');
      practiceTabRef.current?.focus();
    }
  }

  return (
    <div>
      <button type="button" className="breadcrumb" onClick={onBack}>
        <ArrowRight size={16} aria-hidden="true" />
        <span>חזרה לכל הנושאים</span>
      </button>

      <div className="topic-header">
        <h1>
          {topic.order}. <BidiText text={topic.title} />
        </h1>
        <p className="topic-header-sub">
          <BidiText text={topic.subtitle} />
        </p>
        <span className="topic-source-tag">
          <BidiText text={topic.sourceUnits} />
        </span>
      </div>

      <div
        role="tablist"
        aria-label="תצוגת נושא"
        className="tablist"
        onKeyDown={handleTabKeyDown}
      >
        <button
          ref={summaryTabRef}
          id={`tab-summary-${topic.id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'summary'}
          tabIndex={activeTab === 'summary' ? 0 : -1}
          className="tab-btn"
          onClick={() => setActiveTab('summary')}
        >
          תקציר הנושא
        </button>
        <button
          ref={practiceTabRef}
          id={`tab-practice-${topic.id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === 'practice'}
          tabIndex={activeTab === 'practice' ? 0 : -1}
          className="tab-btn"
          onClick={() => setActiveTab('practice')}
        >
          תרגול שאלות ({questions.length})
        </button>
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`tab-summary-${topic.id}`}
        hidden={activeTab !== 'summary'}
      >
        <TopicSummaryView
          topic={topic}
          onStartPractice={() => setActiveTab('practice')}
        />
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`tab-practice-${topic.id}`}
        hidden={activeTab !== 'practice'}
      >
        <TopicPracticeView
          key={topic.id}
          questions={questions}
          progress={progress}
          onAttempt={onAttempt}
          onToggleBookmark={onToggleBookmark}
        />
      </div>
    </div>
  );
}
