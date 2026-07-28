import { Deck, Flashcard, RawFlashcard } from '../types';

const STORAGE_KEY = 'notes_to_flashcards_decks_v1';

/**
 * SM-2 Spaced Repetition Rating values:
 * 1 = Again (Failed, reset repetition)
 * 2 = Hard (Difficult recall, slight increase in interval)
 * 3 = Good (Successful recall, standard interval)
 * 4 = Easy (Instant recall, larger interval boost)
 */
export function calculateSM2(
  rating: number, // 1 to 4
  repetitions: number,
  interval: number,
  easeFactor: number
): { repetitions: number; interval: number; easeFactor: number; dueDate: string } {
  let newRepetitions = repetitions;
  let newInterval = interval;
  let newEaseFactor = easeFactor;

  // Grade scale mapping (1-4 mapped to 0-5 for SM2 standard):
  // 1 (Again) -> q=1
  // 2 (Hard)  -> q=3
  // 3 (Good)  -> q=4
  // 4 (Easy)  -> q=5
  const q = rating === 1 ? 1 : rating === 2 ? 3 : rating === 3 ? 4 : 5;

  if (q >= 3) {
    // Correct response
    if (repetitions === 0) {
      newInterval = 1;
    } else if (repetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * easeFactor);
    }
    newRepetitions = repetitions + 1;
  } else {
    // Incorrect response (Again)
    newRepetitions = 0;
    newInterval = 1;
  }

  // Calculate new Ease Factor
  newEaseFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (newEaseFactor < 1.3) newEaseFactor = 1.3;

  const now = new Date();
  now.setDate(now.getDate() + newInterval);
  const dueDate = now.toISOString();

  return {
    repetitions: newRepetitions,
    interval: newInterval,
    easeFactor: newEaseFactor,
    dueDate,
  };
}

/**
 * Storage manager for Decks & Cards
 */
export class DeckStore {
  private decks: Deck[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        this.decks = JSON.parse(data);
      } else {
        this.decks = [];
      }
    } catch (e) {
      console.error('Failed to load decks from localStorage', e);
      this.decks = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.decks));
    } catch (e) {
      console.error('Failed to save decks to localStorage', e);
    }
  }

  public getDecks(): Deck[] {
    return [...this.decks];
  }

  public getDeck(id: string): Deck | undefined {
    return this.decks.find((d) => d.id === id);
  }

  public saveDeck(deck: Deck): Deck {
    const existingIndex = this.decks.findIndex((d) => d.id === deck.id);
    if (existingIndex >= 0) {
      this.decks[existingIndex] = { ...deck, updatedAt: new Date().toISOString() };
    } else {
      this.decks.unshift(deck);
    }
    this.saveToStorage();
    return deck;
  }

  public createDeckFromRawCards(
    title: string,
    description: string,
    sourceFileName: string,
    fileType: string,
    rawCards: (RawFlashcard & { sourceLabel: string; chunkIndex?: number; sourceSnippet?: string })[]
  ): Deck {
    const now = new Date().toISOString();
    const flashcards: Flashcard[] = rawCards.map((c, idx) => ({
      ...c,
      id: `card_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
      status: 'accepted',
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      dueDate: now,
      history: [],
      tags: [c.type, c.difficulty],
    }));

    const tags = Array.from(new Set(flashcards.flatMap((fc) => fc.tags || [])));

    const newDeck: Deck = {
      id: `deck_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: title || sourceFileName || 'Untitled Study Deck',
      description,
      createdAt: now,
      updatedAt: now,
      sourceFileName,
      sourceFileType: fileType,
      cards: flashcards,
      tags,
    };

    return this.saveDeck(newDeck);
  }

  public deleteDeck(deckId: string): boolean {
    const initLen = this.decks.length;
    this.decks = this.decks.filter((d) => d.id !== deckId);
    if (this.decks.length !== initLen) {
      this.saveToStorage();
      return true;
    }
    return false;
  }

  public updateCardInDeck(deckId: string, updatedCard: Flashcard): boolean {
    const deck = this.getDeck(deckId);
    if (!deck) return false;

    const idx = deck.cards.findIndex((c) => c.id === updatedCard.id);
    if (idx >= 0) {
      deck.cards[idx] = updatedCard;
      deck.updatedAt = new Date().toISOString();
      this.saveDeck(deck);
      return true;
    }
    return false;
  }

  public deleteCardFromDeck(deckId: string, cardId: string): boolean {
    const deck = this.getDeck(deckId);
    if (!deck) return false;

    deck.cards = deck.cards.filter((c) => c.id !== cardId);
    deck.updatedAt = new Date().toISOString();
    this.saveDeck(deck);
    return true;
  }

  public recordCardReview(deckId: string, cardId: string, rating: number): Flashcard | null {
    const deck = this.getDeck(deckId);
    if (!deck) return null;

    const card = deck.cards.find((c) => c.id === cardId);
    if (!card) return null;

    const sm2Result = calculateSM2(
      rating,
      card.repetitions || 0,
      card.interval || 0,
      card.easeFactor || 2.5
    );

    const nowIso = new Date().toISOString();
    const updatedCard: Flashcard = {
      ...card,
      repetitions: sm2Result.repetitions,
      interval: sm2Result.interval,
      easeFactor: sm2Result.easeFactor,
      dueDate: sm2Result.dueDate,
      lastReviewed: nowIso,
      history: [...(card.history || []), { date: nowIso, rating }],
    };

    this.updateCardInDeck(deckId, updatedCard);
    return updatedCard;
  }

  // Export functions
  public exportDeckToJson(deck: Deck): string {
    return JSON.stringify(deck, null, 2);
  }

  public exportDeckToAnkiCsv(deck: Deck): string {
    const header = 'Front,Back,Type,Difficulty,Source\n';
    const rows = deck.cards.map((c) => {
      const front = `"${c.question.replace(/"/g, '""')}"`;
      const back = `"${c.answer.replace(/"/g, '""')}"`;
      const type = `"${c.type}"`;
      const diff = `"${c.difficulty}"`;
      const src = `"${(c.sourceLabel || '').replace(/"/g, '""')}"`;
      return `${front},${back},${type},${diff},${src}`;
    });
    return header + rows.join('\n');
  }

  public exportDeckToMarkdown(deck: Deck): string {
    let md = `# ${deck.title}\n\n`;
    if (deck.description) md += `${deck.description}\n\n`;
    md += `*Source file: ${deck.sourceFileName || 'N/A'} | Total Cards: ${deck.cards.length}*\n\n---\n\n`;

    deck.cards.forEach((c, idx) => {
      md += `### Card ${idx + 1} [${c.type.toUpperCase()} - ${c.difficulty}]\n`;
      md += `**Q:** ${c.question}\n\n`;
      md += `**A:** ${c.answer}\n\n`;
      if (c.sourceLabel) md += `*Source: ${c.sourceLabel}*\n\n`;
      md += `---\n\n`;
    });

    return md;
  }

  public importDeckFromJson(jsonString: string): Deck {
    const data = JSON.parse(jsonString);
    if (!data || !Array.isArray(data.cards)) {
      throw new Error('Invalid deck JSON structure. Must contain a cards array.');
    }

    const importedDeck: Deck = {
      id: `deck_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: data.title || 'Imported Deck',
      description: data.description || 'Imported flashcards',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sourceFileName: data.sourceFileName || 'Imported JSON',
      sourceFileType: 'json',
      cards: data.cards,
      tags: data.tags || ['imported'],
    };

    return this.saveDeck(importedDeck);
  }
}

export const deckStore = new DeckStore();
