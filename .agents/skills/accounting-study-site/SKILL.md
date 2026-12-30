---
name: accounting-study-site
description: Development workflow, question authoring conventions, verification checks, and privacy guardrails for the Intro to Accounting (מבוא לחשבונאות) exam prep web app.
---
# Accounting Exam Prep Study Site

Hebrew RTL React + Vite + TypeScript study app (Vanilla CSS, deployed via GitHub Pages).

## Key Commands
- `npm run dev` — start local Vite dev server
- `npm run verify` — validate all 7 topics, balanced journal entries, numeric/MCQ grading logic, and account option coverage
- `npm run build` — run `tsc -b && vite build`
- `npm run lint` — run `oxlint`

## Project Structure
- `src/types/accounting.ts` — domain types (`TopicId`, `Topic`, `TopicSummary`, `Question`, `JournalLine`, `UserAnswer`)
- `src/utils/grading.ts` — RTL-safe numeric parser (`parseNumericInput`) and order-insensitive journal/MCQ/numeric grader
- `src/utils/storage.ts` — `localStorage` persistence (`accounting_exam_prep_v1`)
- `src/data/topics/01-recording.ts` .. `07-worksheet-statements.ts` — topic summaries and short exam-prep questions (15 per topic, 105 total incl. 49 exam-level)
- `src/data/index.ts` — aggregated topics, questions, and helpers
- `src/styles/tokens.css` & `src/index.css` — warm academic ledger light theme, logical RTL CSS properties
- `src/components/` — modular views (`HomeView`, `TopicView`, `ExamSimView`, `MistakesView`) and input widgets (`McqInput`, `NumericInput`, `JournalEntryBuilder`, `ExplanationPanel`)
- `scripts/verify-questions.ts` — automated question-bank balance & grading tests

## Authoring Rules for New Questions
1. Follow Ofer Ilan's exact Hebrew terminology with English/course abbreviations in parentheses where taught (`FIFO`, `ר״ק`, `סטורנו`, `מע״מ`).
2. Keep each question focused on a single crisp calculation, concept, or short journal entry (30–90 seconds).
3. Every `journal` question must balance (`sum(debit) === sum(credit)`), use positive amounts, and include every expected account in `accountOptions` alongside plausible distractors.
4. Always provide concise `explanationSteps` and a sharp `examTrapTip`.
5. Run `npm run verify && npm run build` after any content change.

## Strict Privacy Rule
This repository is **PUBLIC**. Never copy, stage, or commit raw Google Drive files (`*.pdf`, `*.xlsx`, `*.xls`, `*.docx`), transcripts, or administrative tracking files (`מעקב נוכחות`, `מעקב מטלות`, `מעקב תמריצים`). Keep raw materials strictly in `/home/antigravity/course-materials/`.
