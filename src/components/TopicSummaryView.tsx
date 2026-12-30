import { AlertTriangle, ArrowLeft } from 'lucide-react';
import type { Topic } from '../types/accounting';
import { JournalTable } from './JournalTable';

interface TopicSummaryViewProps {
  topic: Topic;
  onStartPractice: () => void;
}

export function TopicSummaryView({ topic, onStartPractice }: TopicSummaryViewProps) {
  const { summary } = topic;

  return (
    <div className="summary-panel">
      <section className="summary-card">
        <h2>מבט על</h2>
        <p className="summary-overview">{summary.overview}</p>
      </section>

      <section className="summary-card">
        <h2>עקרונות מרכזיים</h2>
        <ul className="bullet-list">
          {summary.principles.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="summary-card">
        <h2>נוסחאות מפתח</h2>
        <div className="formula-list">
          {summary.formulas.map((f, idx) => (
            <div key={idx} className="formula-box">
              <span className="formula-label">{f.label}</span>
              <div className="formula-expr">{f.expression}</div>
              {f.note && <span className="formula-note">{f.note}</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="summary-card">
        <h2>פקודות יומן מפתח</h2>
        <div className="key-entries-grid">
          {summary.keyEntries.map((entry, idx) => (
            <div key={idx} className="key-entry-card">
              <div className="key-entry-title">{entry.title}</div>
              <JournalTable
                lines={entry.lines}
                caption={`פקודת יומן: ${entry.title}`}
              />
              {entry.note && <p className="key-entry-note">{entry.note}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="worked-example">
        <h3>דוגמה קצרה פתורה: {summary.workedExample.title}</h3>
        <p>{summary.workedExample.scenario}</p>
        <ol className="steps-list">
          {summary.workedExample.steps.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>
        <div className="worked-answer">תוצאה: {summary.workedExample.answer}</div>
      </section>

      <section className="traps-box">
        <h3>
          <AlertTriangle size={18} aria-hidden="true" />
          <span>מוקשי מבחן נפוצים</span>
        </h3>
        <ul className="bullet-list">
          {summary.examTraps.map((trap, idx) => (
            <li key={idx}>{trap}</li>
          ))}
        </ul>
      </section>

      <div className="summary-cta">
        <button type="button" className="btn btn-primary" onClick={onStartPractice}>
          <span>מעבר לתרגול השאלות</span>
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
