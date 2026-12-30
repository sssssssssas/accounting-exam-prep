import { BookOpen, ClipboardCheck, RotateCcw } from 'lucide-react';

export type ActiveRoute =
  | { view: 'home' }
  | { view: 'topic'; topicId: string; tab?: 'summary' | 'practice' }
  | { view: 'exam' }
  | { view: 'mistakes' };

interface HeaderProps {
  route: ActiveRoute;
  mistakesCount: number;
  onNavigate: (next: ActiveRoute) => void;
}

export function Header({ route, mistakesCount, onNavigate }: HeaderProps) {
  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        דילוג לתוכן הראשי
      </a>
      <div className="header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate({ view: 'home' })}
        >
          <span className="brand-mark" aria-hidden="true">
            <BookOpen size={19} strokeWidth={2.2} />
          </span>
          <span>
            <span className="brand-title">מבוא לחשבונאות</span>
            <span className="brand-subtitle">הכנה למבחן · 7 נושאים</span>
          </span>
        </button>

        <nav className="primary-nav" aria-label="ניווט ראשי">
          <button
            type="button"
            className="nav-btn"
            aria-current={route.view === 'home' || route.view === 'topic' ? 'page' : undefined}
            onClick={() => onNavigate({ view: 'home' })}
          >
            <BookOpen size={16} aria-hidden="true" />
            <span>נושאים</span>
          </button>

          <button
            type="button"
            className="nav-btn"
            aria-current={route.view === 'exam' ? 'page' : undefined}
            onClick={() => onNavigate({ view: 'exam' })}
          >
            <ClipboardCheck size={16} aria-hidden="true" />
            <span>סימולציית מבחן</span>
          </button>

          <button
            type="button"
            className="nav-btn"
            aria-current={route.view === 'mistakes' ? 'page' : undefined}
            onClick={() => onNavigate({ view: 'mistakes' })}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>חזרה על טעויות</span>
            <span className={`nav-badge${mistakesCount === 0 ? ' zero' : ''}`} aria-label={`${mistakesCount} שאלות בתור הטעויות`}>
              {mistakesCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
