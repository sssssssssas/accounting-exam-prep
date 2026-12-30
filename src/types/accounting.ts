export type TopicId =
  | 'recording'
  | 'storno-cutoff'
  | 'inventory'
  | 'fixed-assets'
  | 'liabilities'
  | 'equity'
  | 'worksheet-statements';

export type Difficulty = 'basic' | 'practice' | 'exam';

export type JournalSide = 'debit' | 'credit';

export interface JournalLine {
  side: JournalSide;
  account: string;
  amount: number;
}

export interface FormulaItem {
  label: string;
  expression: string;
  note?: string;
}

export interface KeyJournalEntry {
  title: string;
  lines: JournalLine[];
  note?: string;
}

export interface WorkedExample {
  title: string;
  scenario: string;
  steps: string[];
  answer: string;
}

export interface TopicSummary {
  overview: string;
  principles: string[];
  formulas: FormulaItem[];
  keyEntries: KeyJournalEntry[];
  workedExample: WorkedExample;
  examTraps: string[];
}

export interface BaseQuestion {
  id: string;
  topicId: TopicId;
  difficulty: Difficulty;
  sourceTag: string;
  prompt: string;
  hint?: string;
  explanationSteps: string[];
  examTrapTip: string;
  journalSolution?: JournalLine[];
}

export interface McqQuestion extends BaseQuestion {
  kind: 'mcq';
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export interface NumericQuestion extends BaseQuestion {
  kind: 'numeric';
  correctValue: number;
  tolerance?: number;
  unit?: string;
  allowNegative?: boolean;
  inputLabel?: string;
}

export interface JournalQuestion extends BaseQuestion {
  kind: 'journal';
  accountOptions: string[];
  expectedEntries: JournalLine[];
  minRows?: number;
}

export type Question = McqQuestion | NumericQuestion | JournalQuestion;

export interface Topic {
  id: TopicId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  sourceUnits: string;
  summary: TopicSummary;
}

export interface JournalDraftRow {
  id: string;
  side: JournalSide;
  account: string;
  amountRaw: string;
}

export type UserAnswer =
  | { kind: 'mcq'; selectedIndex: number }
  | { kind: 'numeric'; rawValue: string }
  | { kind: 'journal'; rows: JournalDraftRow[] };

export interface GradeResult {
  isCorrect: boolean;
  feedbackDetail?: string;
}

export interface AnsweredRecord {
  isCorrect: boolean;
  attempts: number;
  lastAnsweredAt: number;
}

export interface ExamHistoryItem {
  date: number;
  scorePct: number;
  correct: number;
  total: number;
  durationSec: number;
}

export interface ProgressState {
  answered: Record<string, AnsweredRecord>;
  mistakes: string[];
  bookmarks: string[];
  examHistory: ExamHistoryItem[];
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  basic: 'בסיס',
  practice: 'תרגול',
  exam: 'רמת מבחן',
};

export const QUESTION_KIND_LABELS: Record<Question['kind'], string> = {
  mcq: 'שאלה אמריקאית',
  numeric: 'חישוב מספרי',
  journal: 'פקודת יומן',
};

export const SIDE_LABELS: Record<JournalSide, string> = {
  debit: 'חובה',
  credit: 'זכות',
};
