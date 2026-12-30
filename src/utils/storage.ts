import type { ExamHistoryItem, ProgressState } from '../types/accounting';

const STORAGE_KEY = 'accounting_exam_prep_v1';

export function createEmptyProgress(): ProgressState {
  return {
    answered: {},
    mistakes: [],
    bookmarks: [],
    examHistory: [],
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      answered: parsed.answered && typeof parsed.answered === 'object' ? parsed.answered : {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes.filter((id) => typeof id === 'string') : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks.filter((id) => typeof id === 'string') : [],
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordQuestionAttempt(
  state: ProgressState,
  questionId: string,
  isCorrect: boolean,
  options?: { clearMistakeOnCorrect?: boolean }
): ProgressState {
  const prev = state.answered[questionId];
  const answered = {
    ...state.answered,
    [questionId]: {
      isCorrect,
      attempts: (prev?.attempts ?? 0) + 1,
      lastAnsweredAt: Date.now(),
    },
  };

  let mistakes = state.mistakes;
  if (!isCorrect) {
    if (!mistakes.includes(questionId)) {
      mistakes = [...mistakes, questionId];
    }
  } else if (options?.clearMistakeOnCorrect) {
    mistakes = mistakes.filter((id) => id !== questionId);
  }

  return { ...state, answered, mistakes };
}

export function toggleBookmark(state: ProgressState, questionId: string): ProgressState {
  const exists = state.bookmarks.includes(questionId);
  const bookmarks = exists
    ? state.bookmarks.filter((id) => id !== questionId)
    : [...state.bookmarks, questionId];
  return { ...state, bookmarks };
}

export function appendExamResult(state: ProgressState, entry: ExamHistoryItem): ProgressState {
  const examHistory = [entry, ...state.examHistory].slice(0, 20);
  return { ...state, examHistory };
}
