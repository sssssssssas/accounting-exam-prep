import { useId } from 'react';
import type { JournalLine } from '../types/accounting';
import { SIDE_LABELS } from '../types/accounting';
import { formatNumber, sumJournalSide } from '../utils/grading';
import { BidiText } from './BidiText';

interface JournalTableProps {
  lines: JournalLine[];
  caption: string;
  showTotals?: boolean;
}

export function JournalTable({ lines, caption, showTotals = false }: JournalTableProps) {
  const captionId = useId();
  const totalDebit = sumJournalSide(lines, 'debit');
  const totalCredit = sumJournalSide(lines, 'credit');

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="table-wrapper"
    >
      <table className="journal-table">
        <caption id={captionId} className="visually-hidden">
          {caption}
        </caption>
        <thead>
          <tr>
            <th scope="col">צד</th>
            <th scope="col">שם החשבון</th>
            <th scope="col" className="col-amount">
              חובה (₪)
            </th>
            <th scope="col" className="col-amount">
              זכות (₪)
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, idx) => (
            <tr key={`${line.side}-${line.account}-${idx}`}>
              <td>
                <span className={`side-pill ${line.side}`}>{SIDE_LABELS[line.side]}</span>
              </td>
              <td>
                <BidiText text={line.account} />
              </td>
              <td className="col-amount">
                {line.side === 'debit' ? <span className="num-ltr">{formatNumber(line.amount)}</span> : ''}
              </td>
              <td className="col-amount">
                {line.side === 'credit' ? <span className="num-ltr">{formatNumber(line.amount)}</span> : ''}
              </td>
            </tr>
          ))}
          {showTotals && (
            <tr className="total-row">
              <td colSpan={2}>סה״כ</td>
              <td className="col-amount">
                <span className="num-ltr">{formatNumber(totalDebit)}</span>
              </td>
              <td className="col-amount">
                <span className="num-ltr">{formatNumber(totalCredit)}</span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
