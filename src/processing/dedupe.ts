import { Flashcard, RawFlashcard } from '../types';

/**
 * Normalizes string for text similarity comparison.
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .trim();
}

/**
 * Calculates Jaccard similarity between two strings based on words.
 */
function wordJaccardSimilarity(str1: string, str2: string): number {
  const set1 = new Set(normalizeText(str1).split(/\s+/).filter(Boolean));
  const set2 = new Set(normalizeText(str2).split(/\s+/).filter(Boolean));

  if (set1.size === 0 || set2.size === 0) return 0;

  let intersection = 0;
  for (const w of set1) {
    if (set2.has(w)) intersection++;
  }

  const union = set1.size + set2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Removes near-duplicate flashcards across chunks.
 */
export function deduplicateCards<T extends RawFlashcard | Flashcard>(
  cards: T[],
  threshold = 0.75
): T[] {
  const uniqueCards: T[] = [];

  for (const card of cards) {
    let isDuplicate = false;
    for (const existing of uniqueCards) {
      const qSim = wordJaccardSimilarity(card.question, existing.question);
      const aSim = wordJaccardSimilarity(card.answer, existing.answer);

      // If questions are >75% similar or both question & answer are moderately similar
      if (qSim >= threshold || (qSim >= 0.6 && aSim >= 0.6)) {
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      uniqueCards.push(card);
    }
  }

  return uniqueCards;
}
