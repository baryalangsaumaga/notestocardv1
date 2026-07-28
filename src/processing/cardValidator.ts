import { RawFlashcard } from '../types';

/**
 * Cleans markdown code fences if present in model output.
 */
function cleanJsonOutput(raw: string): string {
  let text = raw.trim();
  // Remove markdown json block if wrapped
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  return text.trim();
}

/**
 * Validates raw model output against flashcard schema.
 * Returns valid cards array or null if invalid JSON.
 */
export function validateCards(raw: string): RawFlashcard[] | null {
  try {
    const cleaned = cleanJsonOutput(raw);
    const parsed = JSON.parse(cleaned);

    // If wrapped in an object like { flashcards: [...] } or { cards: [...] }
    let list: any[] = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const keys = Object.keys(parsed);
      for (const k of keys) {
        if (Array.isArray(parsed[k])) {
          list = parsed[k];
          break;
        }
      }
    }

    if (!Array.isArray(list)) return null;

    const validCards: RawFlashcard[] = [];

    for (const c of list) {
      if (!c || typeof c !== 'object') continue;
      const question = typeof c.question === 'string' ? c.question.trim() : '';
      const answer = typeof c.answer === 'string' ? c.answer.trim() : '';
      let type = typeof c.type === 'string' ? c.type.toLowerCase() : 'recall';
      let difficulty = typeof c.difficulty === 'string' ? c.difficulty.toLowerCase() : 'medium';

      if (!['recall', 'application', 'misconception'].includes(type)) {
        type = 'recall';
      }
      if (!['easy', 'medium', 'hard'].includes(difficulty)) {
        difficulty = 'medium';
      }

      if (question.length > 3 && answer.length > 3) {
        validCards.push({
          question,
          answer,
          type: type as any,
          difficulty: difficulty as any,
        });
      }
    }

    return validCards.length > 0 ? validCards : null;
  } catch (e) {
    return null;
  }
}

export const REPAIR_MESSAGE =
  'Your last response was not valid JSON, or didn\'t match the required schema. Return ONLY the corrected JSON array, nothing else.';
