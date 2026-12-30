import type {
  GradeResult,
  JournalDraftRow,
  JournalLine,
  Question,
  UserAnswer,
} from '../types/accounting';

const DEFAULT_TOLERANCE = 0.5;

/**
 * Parses numeric user input tolerantly:
 * - Strips commas, whitespace, bidi control chars, ₪, ש"ח, ש״ח, אחוז, %
 * - Normalizes Unicode minus signs (U+2212, en-dash) to ASCII '-'
 * - Supports accounting parentheses negative syntax like (5,000) -> -5000
 */
export function parseNumericInput(raw: string): number | null {
  if (!raw) return null;
  let cleaned = raw
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/₪/g, '')
    .replace(/ש["״׳']?ח/g, '')
    .replace(/%/g, '')
    .replace(/,/g, '')
    .replace(/\s+/g, '');

  if (!cleaned) return null;

  // Handle accounting parentheses format: (1234.5) => -1234.5
  const parenMatch = cleaned.match(/^\(([0-9]+(?:\.[0-9]+)?)\)$/);
  if (parenMatch) {
    cleaned = `-${parenMatch[1]}`;
  }

  // Handle trailing minus from RTL display copy-paste, e.g. 5000-
  const trailingMinus = cleaned.match(/^([0-9]+(?:\.[0-9]+)?)-$/);
  if (trailingMinus) {
    cleaned = `-${trailingMinus[1]}`;
  }

  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value: number): string {
  const abs = Math.abs(value);
  const hasDecimals = Math.abs(abs - Math.round(abs)) > 1e-6;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(abs);
  return value < 0 ? `-${formatted}` : formatted;
}

export function normalizeJournalRows(rows: JournalDraftRow[]): {
  entries: JournalLine[];
  error?: string;
} {
  const entries: JournalLine[] = [];
  for (const row of rows) {
    const hasAccount = row.account.trim().length > 0;
    const hasAmount = row.amountRaw.trim().length > 0;
    if (!hasAccount && !hasAmount) {
      continue; // ignore empty spacer rows
    }
    if (!hasAccount) {
      return { entries: [], error: 'יש לבחור שם חשבון בכל שורה שבה הוזן סכום.' };
    }
    const amount = parseNumericInput(row.amountRaw);
    if (amount === null || amount <= 0) {
      return { entries: [], error: `הסכום בשורה "${row.account}" חייב להיות מספר חיובי.` };
    }
    entries.push({
      side: row.side,
      account: row.account.trim(),
      amount,
    });
  }
  return { entries };
}

function aggregateJournalLines(lines: JournalLine[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    const key = `${line.side}::${line.account.trim()}`;
    map.set(key, (map.get(key) ?? 0) + line.amount);
  }
  return map;
}

export function sumJournalSide(lines: { side: 'debit' | 'credit'; amount: number }[], side: 'debit' | 'credit'): number {
  return lines.reduce((acc, row) => (row.side === side ? acc + row.amount : acc), 0);
}

export function gradeQuestion(question: Question, answer: UserAnswer | undefined): GradeResult {
  if (!answer) {
    return { isCorrect: false, feedbackDetail: 'לא הוזנה תשובה.' };
  }

  if (question.kind === 'mcq') {
    if (answer.kind !== 'mcq') {
      return { isCorrect: false, feedbackDetail: 'יש לבחור תשובה אחת.' };
    }
    const isCorrect = answer.selectedIndex === question.correctIndex;
    return {
      isCorrect,
      feedbackDetail: isCorrect ? undefined : 'התשובה שנבחרה אינה נכונה — בדוק את ההסבר שלב-אחר-שלב.',
    };
  }

  if (question.kind === 'numeric') {
    if (answer.kind !== 'numeric') {
      return { isCorrect: false, feedbackDetail: 'יש להזין ערך מספרי.' };
    }
    const parsed = parseNumericInput(answer.rawValue);
    if (parsed === null) {
      return { isCorrect: false, feedbackDetail: 'לא ניתן לקרוא את המספר שהוזן. הזן ספרות בלבד (אפשר פסיקים או סימן מינוס).' };
    }
    const tol = question.tolerance ?? DEFAULT_TOLERANCE;
    const isCorrect = Math.abs(parsed - question.correctValue) <= tol;
    return {
      isCorrect,
      feedbackDetail: isCorrect
        ? undefined
        : `הערך שהוזן (${formatNumber(parsed)}) שונה מהתוצאה הנכונה (${formatNumber(question.correctValue)}).`,
    };
  }

  // journal
  if (answer.kind !== 'journal') {
    return { isCorrect: false, feedbackDetail: 'יש למלא לפחות שורת חובה ושורת זכות.' };
  }

  const normalized = normalizeJournalRows(answer.rows);
  if (normalized.error) {
    return { isCorrect: false, feedbackDetail: normalized.error };
  }
  if (normalized.entries.length < 2) {
    return { isCorrect: false, feedbackDetail: 'פקודת יומן חייבת לכלול לפחות שורת חובה אחת ושורת זכות אחת.' };
  }

  const totalDebit = sumJournalSide(normalized.entries, 'debit');
  const totalCredit = sumJournalSide(normalized.entries, 'credit');
  if (Math.abs(totalDebit - totalCredit) > DEFAULT_TOLERANCE) {
    return {
      isCorrect: false,
      feedbackDetail: `הפקודה אינה מאוזנת: סה״כ חובה (${formatNumber(totalDebit)}) שונה מסה״כ זכות (${formatNumber(totalCredit)}).`,
    };
  }

  const expectedMap = aggregateJournalLines(question.expectedEntries);
  const actualMap = aggregateJournalLines(normalized.entries);

  if (expectedMap.size !== actualMap.size) {
    return {
      isCorrect: false,
      feedbackDetail: 'הפקודה מאוזנת, אך החשבונות או מספר השורות אינם תואמים לפתרון.',
    };
  }

  for (const [key, expectedAmount] of expectedMap.entries()) {
    const actualAmount = actualMap.get(key);
    if (actualAmount === undefined) {
      const [side, account] = key.split('::');
      const sideHe = side === 'debit' ? 'חובה' : 'זכות';
      return {
        isCorrect: false,
        feedbackDetail: `חסר רישום בצד ${sideHe} עבור החשבון "${account}".`,
      };
    }
    if (Math.abs(actualAmount - expectedAmount) > DEFAULT_TOLERANCE) {
      const [, account] = key.split('::');
      return {
        isCorrect: false,
        feedbackDetail: `הסכום בחשבון "${account}" אינו תואם לתוצאה הצפויה.`,
      };
    }
  }

  return { isCorrect: true };
}

export function isAnswerReady(question: Question, answer: UserAnswer | undefined): boolean {
  if (!answer) return false;
  if (question.kind === 'mcq') {
    return answer.kind === 'mcq' && answer.selectedIndex >= 0 && answer.selectedIndex <= 3;
  }
  if (question.kind === 'numeric') {
    return answer.kind === 'numeric' && answer.rawValue.trim().length > 0;
  }
  if (question.kind === 'journal') {
    if (answer.kind !== 'journal') return false;
    return answer.rows.some((r) => r.account.trim().length > 0 || r.amountRaw.trim().length > 0);
  }
  return false;
}

export function createInitialJournalRows(minRows = 2): JournalDraftRow[] {
  const count = Math.max(2, minRows);
  return Array.from({ length: count }, (_, idx) => ({
    id: `row-${Date.now()}-${idx}`,
    side: idx === 0 ? 'debit' : 'credit',
    account: '',
    amountRaw: '',
  }));
}
