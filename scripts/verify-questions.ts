import assert from 'node:assert/strict';
import { QUESTIONS, TOPICS } from '../src/data/index.ts';
import type { JournalLine } from '../src/types/accounting.ts';
import { gradeQuestion, parseNumericInput, sumJournalSide } from '../src/utils/grading.ts';

function assertBalanced(lines: JournalLine[], label: string): void {
  assert.ok(lines.length >= 2, `${label}: expected at least 2 lines`);
  for (const line of lines) {
    assert.ok(line.account.trim().length > 0, `${label}: empty account name`);
    assert.ok(Number.isFinite(line.amount) && line.amount > 0, `${label}: invalid amount ${line.amount}`);
  }
  const debit = sumJournalSide(lines, 'debit');
  const credit = sumJournalSide(lines, 'credit');
  assert.ok(
    Math.abs(debit - credit) <= 0.01,
    `${label}: unbalanced journal entry (debit=${debit}, credit=${credit})`
  );
}

// 1. Validate topics
assert.equal(TOPICS.length, 7, `Expected 7 topics, got ${TOPICS.length}`);
const topicIds = new Set(TOPICS.map((t) => t.id));
assert.equal(topicIds.size, 7, 'Duplicate topic IDs detected');

for (const topic of TOPICS) {
  assert.ok(topic.summary.overview.length >= 20, `${topic.id}: overview too short`);
  assert.ok(topic.summary.principles.length >= 3, `${topic.id}: need at least 3 principles`);
  assert.ok(topic.summary.formulas.length >= 2, `${topic.id}: need at least 2 formulas`);
  assert.ok(topic.summary.keyEntries.length >= 2, `${topic.id}: need at least 2 keyEntries`);
  assert.ok(topic.summary.examTraps.length >= 2, `${topic.id}: need at least 2 examTraps`);
  for (const entry of topic.summary.keyEntries) {
    assertBalanced(entry.lines, `Summary ${topic.id} "${entry.title}"`);
  }
}

// 2. Validate questions
const seenIds = new Set<string>();
const countsByTopic = new Map<string, number>();

for (const q of QUESTIONS) {
  assert.ok(!seenIds.has(q.id), `Duplicate question ID: ${q.id}`);
  seenIds.add(q.id);
  assert.ok(topicIds.has(q.topicId), `${q.id}: unknown topicId ${q.topicId}`);
  assert.ok(q.prompt.trim().length >= 15, `${q.id}: prompt too short`);
  assert.ok(q.explanationSteps.length >= 2, `${q.id}: need at least 2 explanation steps`);
  assert.ok(q.examTrapTip.trim().length >= 10, `${q.id}: examTrapTip too short`);

  if (q.journalSolution) {
    assertBalanced(q.journalSolution, `Question ${q.id} journalSolution`);
  }

  if (q.kind === 'mcq') {
    assert.equal(q.options.length, 4, `${q.id}: MCQ must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `${q.id}: invalid correctIndex`);
    assert.equal(new Set(q.options.map((o) => o.trim())).size, 4, `${q.id}: duplicate MCQ options`);
  } else if (q.kind === 'numeric') {
    assert.ok(Number.isFinite(q.correctValue), `${q.id}: non-finite numeric answer`);
  } else if (q.kind === 'journal') {
    assertBalanced(q.expectedEntries, `Question ${q.id} expectedEntries`);
    const optionSet = new Set(q.accountOptions.map((a) => a.trim()));
    assert.ok(optionSet.size >= 4, `${q.id}: journal needs >= 4 unique accountOptions`);
    for (const line of q.expectedEntries) {
      assert.ok(
        optionSet.has(line.account.trim()),
        `${q.id}: expected account "${line.account}" missing from accountOptions`
      );
    }
  }

  countsByTopic.set(q.topicId, (countsByTopic.get(q.topicId) ?? 0) + 1);
}

for (const topic of TOPICS) {
  const count = countsByTopic.get(topic.id) ?? 0;
  assert.ok(count >= 15 && count <= 30, `${topic.id}: expected 15-30 questions, got ${count}`);
  const topicQs = QUESTIONS.filter((q) => q.topicId === topic.id);
  const examCount = topicQs.filter((q) => q.difficulty === 'exam').length;
  assert.ok(examCount >= 7, `${topic.id}: expected >= 7 exam-level questions, got ${examCount}`);
  for (const kind of ['mcq', 'numeric', 'journal'] as const) {
    assert.ok(
      topicQs.some((q) => q.kind === kind),
      `${topic.id}: missing question kind "${kind}"`
    );
  }
}

// 3. Test grading engine & numeric parser
assert.equal(parseNumericInput('12,500'), 12500);
assert.equal(parseNumericInput('₪ 4,200.50'), 4200.5);
assert.equal(parseNumericInput('−3,000'), -3000);
assert.equal(parseNumericInput('(5,250)'), -5250);
assert.equal(parseNumericInput('1000-'), -1000);
assert.equal(parseNumericInput('15%'), 15);
assert.equal(parseNumericInput('abc'), null);
assert.equal(parseNumericInput(''), null);

const sampleJournal = QUESTIONS.find((q) => q.kind === 'journal');
assert.ok(sampleJournal && sampleJournal.kind === 'journal');
const reversedRows = [...sampleJournal.expectedEntries].reverse().map((e, i) => ({
  id: String(i),
  side: e.side,
  account: e.account,
  amountRaw: `${e.amount}`,
}));
assert.equal(gradeQuestion(sampleJournal, { kind: 'journal', rows: reversedRows }).isCorrect, true);

const unbalancedRows = [
  { id: '1', side: 'debit' as const, account: sampleJournal.accountOptions[0], amountRaw: '1000' },
  { id: '2', side: 'credit' as const, account: sampleJournal.accountOptions[1], amountRaw: '900' },
];
const unbalRes = gradeQuestion(sampleJournal, { kind: 'journal', rows: unbalancedRows });
assert.equal(unbalRes.isCorrect, false);
assert.ok(unbalRes.feedbackDetail?.includes('אינה מאוזנת'));

const totalExamCount = QUESTIONS.filter((q) => q.difficulty === 'exam').length;
console.log(`VERIFIED OK: ${TOPICS.length} topics, ${QUESTIONS.length} questions (${totalExamCount} exam-level), all journals balanced, grading tests passed.`);
for (const topic of TOPICS) {
  const qs = QUESTIONS.filter((q) => q.topicId === topic.id);
  const byKind = {
    mcq: qs.filter((q) => q.kind === 'mcq').length,
    numeric: qs.filter((q) => q.kind === 'numeric').length,
    journal: qs.filter((q) => q.kind === 'journal').length,
  };
  const exam = qs.filter((q) => q.difficulty === 'exam').length;
  console.log(`  - ${topic.id} (${qs.length}): mcq=${byKind.mcq}, numeric=${byKind.numeric}, journal=${byKind.journal}, exam=${exam}`);
}
