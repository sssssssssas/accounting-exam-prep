import type { Question, Topic, TopicId } from '../types/accounting';
import { RECORDING_QUESTIONS, RECORDING_TOPIC } from './topics/01-recording';
import { STORNO_CUTOFF_QUESTIONS, STORNO_CUTOFF_TOPIC } from './topics/02-storno-cutoff';
import { INVENTORY_QUESTIONS, INVENTORY_TOPIC } from './topics/03-inventory';
import { FIXED_ASSETS_QUESTIONS, FIXED_ASSETS_TOPIC } from './topics/04-fixed-assets';
import { LIABILITIES_QUESTIONS, LIABILITIES_TOPIC } from './topics/05-liabilities';
import { EQUITY_QUESTIONS, EQUITY_TOPIC } from './topics/06-equity';
import {
  WORKSHEET_STATEMENTS_QUESTIONS,
  WORKSHEET_STATEMENTS_TOPIC,
} from './topics/07-worksheet-statements';

export const TOPICS: Topic[] = [
  RECORDING_TOPIC,
  STORNO_CUTOFF_TOPIC,
  INVENTORY_TOPIC,
  FIXED_ASSETS_TOPIC,
  LIABILITIES_TOPIC,
  EQUITY_TOPIC,
  WORKSHEET_STATEMENTS_TOPIC,
];

export const QUESTIONS: Question[] = [
  ...RECORDING_QUESTIONS,
  ...STORNO_CUTOFF_QUESTIONS,
  ...INVENTORY_QUESTIONS,
  ...FIXED_ASSETS_QUESTIONS,
  ...LIABILITIES_QUESTIONS,
  ...EQUITY_QUESTIONS,
  ...WORKSHEET_STATEMENTS_QUESTIONS,
];

export function getTopicById(topicId: TopicId): Topic | undefined {
  return TOPICS.find((t) => t.id === topicId);
}

export function getQuestionsByTopic(topicId: TopicId): Question[] {
  return QUESTIONS.filter((q) => q.topicId === topicId);
}
