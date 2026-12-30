import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { GradeResult, Question } from '../types/accounting';
import { formatNumber } from '../utils/grading';
import { BidiText } from './BidiText';
import { JournalTable } from './JournalTable';

interface ExplanationPanelProps {
  question: Question;
  result: GradeResult;
  clearedMistake?: boolean;
}

export function ExplanationPanel({ question, result, clearedMistake = false }: ExplanationPanelProps) {
  const journalLines =
    question.kind === 'journal' ? question.expectedEntries : question.journalSolution;

  return (
    <div className="explanation-panel" role="status" aria-live="polite">
      <div className={`feedback-banner ${result.isCorrect ? 'correct' : 'wrong'}`}>
        {result.isCorrect ? (
          <CheckCircle2 size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
        ) : (
          <XCircle size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
        )}
        <div>
          <span>
            {result.isCorrect
              ? clearedMistake
                ? 'כל הכבוד! פתרת נכון והשאלה הוסרה מתור הטעויות.'
                : 'תשובה נכונה!'
              : 'לא מדויק — שווה לעבור על ההסבר.'}
          </span>
          {result.feedbackDetail && (
            <span className="feedback-detail">
              <BidiText text={result.feedbackDetail} />
            </span>
          )}
        </div>
      </div>

      <div className="explanation-body">
        {question.kind === 'numeric' && !result.isCorrect && (
          <div>
            <strong>התוצאה הנכונה: </strong>
            <bdi dir="ltr" className="num-ltr">
              {formatNumber(question.correctValue)}
            </bdi>{' '}
            <span>{question.unit ?? '₪'}</span>
          </div>
        )}

        {journalLines && (
          <div>
            <h3>{question.kind === 'journal' ? 'פקודת היומן הנכונה' : 'פקודת היומן להמחשה'}</h3>
            <JournalTable
              lines={journalLines}
              caption="פקודת יומן נכונה"
              showTotals
            />
          </div>
        )}

        <div>
          <h3>פתרון שלב-אחר-שלב</h3>
          <ol className="steps-list">
            {question.explanationSteps.map((step, idx) => (
              <li key={idx}>
                <BidiText text={step} />
              </li>
            ))}
          </ol>
        </div>

        <div className="trap-callout">
          <strong>
            <AlertTriangle
              size={15}
              aria-hidden="true"
              style={{ verticalAlign: '-2px', marginInlineEnd: '0.3rem' }}
            />
            מוקש / טיפ למבחן:{' '}
          </strong>
          <BidiText text={question.examTrapTip} />
        </div>
      </div>
    </div>
  );
}
