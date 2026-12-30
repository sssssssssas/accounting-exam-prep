import { Plus, Trash2 } from 'lucide-react';
import { useId } from 'react';
import type { JournalDraftRow, JournalQuestion, JournalSide } from '../types/accounting';
import { formatNumber, parseNumericInput } from '../utils/grading';
import { BidiText } from './BidiText';

interface JournalEntryBuilderProps {
  question: JournalQuestion;
  rows: JournalDraftRow[];
  disabled?: boolean;
  onChange: (rows: JournalDraftRow[]) => void;
}

export function JournalEntryBuilder({
  question,
  rows,
  disabled = false,
  onChange,
}: JournalEntryBuilderProps) {
  const idPrefix = useId();

  let debitTotal = 0;
  let creditTotal = 0;
  let anyAmount = false;
  for (const row of rows) {
    const parsed = parseNumericInput(row.amountRaw);
    if (parsed !== null && parsed > 0) {
      anyAmount = true;
      if (row.side === 'debit') debitTotal += parsed;
      else creditTotal += parsed;
    }
  }
  const diff = Math.abs(debitTotal - creditTotal);
  const isBalanced = anyAmount && diff <= 0.5;

  function updateRow(rowId: string, patch: Partial<JournalDraftRow>) {
    onChange(rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)));
  }

  function addRow(side: JournalSide) {
    onChange([
      ...rows,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        side,
        account: '',
        amountRaw: '',
      },
    ]);
  }

  function removeRow(rowId: string) {
    if (rows.length <= 2) {
      updateRow(rowId, { account: '', amountRaw: '' });
      return;
    }
    onChange(rows.filter((r) => r.id !== rowId));
  }

  function quickFillAccount(account: string) {
    if (disabled) return;
    const emptyIdx = rows.findIndex((r) => !r.account.trim());
    if (emptyIdx >= 0) {
      const target = rows[emptyIdx];
      updateRow(target.id, { account });
      return;
    }
    onChange([
      ...rows,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        side: debitTotal <= creditTotal ? 'debit' : 'credit',
        account,
        amountRaw: '',
      },
    ]);
  }

  return (
    <div className="journal-builder">
      <div className="field-hint">
        בחר צד (חובה / זכות), בחר שם חשבון מהרשימה או מהתגיות למטה, והזן סכום חיובי בש״ח.
      </div>

      {rows.map((row, idx) => (
        <div key={row.id} className="journal-row">
          <label htmlFor={`${idPrefix}-side-${row.id}`} className="visually-hidden">
            צד בשורה {idx + 1}
          </label>
          <select
            id={`${idPrefix}-side-${row.id}`}
            className={`journal-select journal-side-select ${row.side}`}
            disabled={disabled}
            value={row.side}
            onChange={(e) => updateRow(row.id, { side: e.target.value as JournalSide })}
          >
            <option value="debit">חובה</option>
            <option value="credit">זכות</option>
          </select>

          <label htmlFor={`${idPrefix}-acc-${row.id}`} className="visually-hidden">
            שם החשבון בשורה {idx + 1}
          </label>
          <select
            id={`${idPrefix}-acc-${row.id}`}
            className="journal-select"
            disabled={disabled}
            value={row.account}
            onChange={(e) => updateRow(row.id, { account: e.target.value })}
          >
            <option value="">— בחר חשבון —</option>
            {question.accountOptions.map((account) => (
              <option key={account} value={account}>
                {account}
              </option>
            ))}
          </select>

          <label htmlFor={`${idPrefix}-amt-${row.id}`} className="visually-hidden">
            סכום בש״ח בשורה {idx + 1}
          </label>
          <input
            id={`${idPrefix}-amt-${row.id}`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            disabled={disabled}
            placeholder="סכום (₪)"
            className="journal-amount-input"
            value={row.amountRaw}
            onChange={(e) => updateRow(row.id, { amountRaw: e.target.value })}
          />

          <button
            type="button"
            className="icon-btn remove-row-btn"
            disabled={disabled}
            aria-label={`הסר שורה ${idx + 1}`}
            onClick={() => removeRow(row.id)}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ))}

      <div className="account-chips" role="group" aria-label="בחירה מהירה של חשבונות">
        {question.accountOptions.map((account) => (
          <button
            key={account}
            type="button"
            className="account-chip"
            disabled={disabled}
            onClick={() => quickFillAccount(account)}
          >
            <Plus size={12} aria-hidden="true" />
            <span>
              <BidiText text={account} />
            </span>
          </button>
        ))}
      </div>

      <div className="journal-footer-bar">
        <div className="q-actions-group">
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled || rows.length >= 6}
            onClick={() => addRow('debit')}
          >
            <Plus size={14} aria-hidden="true" />
            <span>שורת חובה</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled || rows.length >= 6}
            onClick={() => addRow('credit')}
          >
            <Plus size={14} aria-hidden="true" />
            <span>שורת זכות</span>
          </button>
        </div>

        <div
          className={`balance-indicator${!anyAmount ? '' : isBalanced ? ' balanced' : ' unbalanced'}`}
          role="status"
          aria-live="polite"
        >
          <span>
            חובה: <strong className="num-ltr">{formatNumber(debitTotal)}</strong>
          </span>
          <span>
            זכות: <strong className="num-ltr">{formatNumber(creditTotal)}</strong>
          </span>
          {anyAmount && (
            <span>
              {isBalanced ? (
                'מאוזן ✓'
              ) : (
                <>
                  פער: <strong className="num-ltr">{formatNumber(diff)}</strong>
                </>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
