import { api } from '../../convex/_generated/api';
import type { StudySet } from '@/types';

import { friendlyFunctionError } from './authErrors';
import { requireConvex } from './convex';

function normalizeStudySet(raw: unknown): StudySet {
  const data = (raw ?? {}) as Record<string, unknown>;
  const summary = typeof data.summary === 'string' ? data.summary : '';
  const flashcards = Array.isArray(data.flashcards)
    ? data.flashcards
        .map((card) => {
          const entry = (card ?? {}) as Record<string, unknown>;
          return {
            question: typeof entry.question === 'string' ? entry.question : '',
            answer: typeof entry.answer === 'string' ? entry.answer : '',
          };
        })
        .filter((card) => card.question && card.answer)
    : [];
  const quiz = Array.isArray(data.quiz)
    ? data.quiz
        .map((question) => {
          const entry = (question ?? {}) as Record<string, unknown>;
          const options = Array.isArray(entry.options)
            ? entry.options.filter((option): option is string => typeof option === 'string')
            : [];
          const answerIndex =
            typeof entry.answerIndex === 'number' && entry.answerIndex >= 0 && entry.answerIndex < options.length
              ? entry.answerIndex
              : 0;
          return {
            question: typeof entry.question === 'string' ? entry.question : '',
            options,
            answerIndex,
            explanation: typeof entry.explanation === 'string' ? entry.explanation : undefined,
          };
        })
        .filter((question) => question.question && question.options.length >= 2)
    : [];

  if (!summary && flashcards.length === 0 && quiz.length === 0) {
    throw new Error('The AI response was empty. Try again with shorter notes.');
  }
  return { summary, flashcards, quiz };
}

/** Builds a study set with Baidu Qianfan ERNIE through the Convex backend. */
export async function generateStudySet(text: string): Promise<StudySet> {
  try {
    const result = await requireConvex().action(api.ai.generateStudySet, { text });
    return normalizeStudySet(result);
  } catch (error) {
    throw new Error(friendlyFunctionError(error));
  }
}

export type GeneratedMaterialKind = 'pdf' | 'slides';

/** Builds a real PDF or PPTX file in Convex file storage and returns its link. */
export async function generateStudyMaterial(kind: GeneratedMaterialKind, text: string): Promise<string> {
  try {
    const result = await requireConvex().action(api.ai.generateStudyMaterial, { kind, text });
    const data = (result ?? {}) as Record<string, unknown>;
    const url = typeof data.url === 'string' ? data.url : '';
    if (!url) throw new Error('The generator did not return a file link.');
    return url;
  } catch (error) {
    throw new Error(friendlyFunctionError(error));
  }
}
