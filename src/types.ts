export type FlashcardType = 'recall' | 'application' | 'misconception';
export type FlashcardDifficulty = 'easy' | 'medium' | 'hard';
export type CardStatus = 'pending' | 'accepted' | 'rejected';

export type QuizType =
  | 'multiple-choice'
  | 'fill-in-blank'
  | 'matching'
  | 'enumeration'
  | 'true-false';

export interface GenerationConfig {
  flashcardTypes: FlashcardType[];
  flashcardCount: number;
  quizTypes: QuizType[];
  quizCount: number;
}

export interface QuizMatchingPair {
  id: string;
  term: string;
  definition: string;
}

export interface QuizQuestionItem {
  id: string;
  cardId?: string;
  questionType: QuizType;
  question: string;
  answer: string;
  difficulty?: FlashcardDifficulty;
  options?: string[]; // for multiple choice
  matchingPairs?: QuizMatchingPair[]; // for matching type
  enumerationItems?: string[]; // for enumeration
  isTrue?: boolean; // for true/false
  explanation?: string;
}

export interface RawFlashcard {
  question: string;
  answer: string;
  type: FlashcardType;
  difficulty: FlashcardDifficulty;
}

export interface Flashcard extends RawFlashcard {
  id: string;
  sourceLabel: string;
  sourceSnippet?: string;
  chunkIndex?: number;
  status: CardStatus;
  tags?: string[];
  // Spaced Repetition (SM-2) Fields
  interval: number; // in days
  easeFactor: number; // default 2.5
  repetitions: number; // count
  dueDate: string; // ISO date string
  lastReviewed?: string; // ISO date string
  history?: { date: string; rating: number }[]; // 1: Again, 2: Hard, 3: Good, 4: Easy
}

export interface Deck {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  sourceFileName?: string;
  sourceFileType?: string;
  cards: Flashcard[];
  quizQuestions?: QuizQuestionItem[];
  generationConfig?: GenerationConfig;
  tags: string[];
}

export type LLMEngineMode = 'web-llm' | 'gemini-server';

export interface ModelInitProgress {
  progress: number; // 0 to 100
  text: string;
  status: 'idle' | 'downloading' | 'ready' | 'error' | 'gemini-ready';
  errorDetails?: string;
}

export interface SlideOrPage {
  pageNum: number;
  label: string;
  text: string;
  notes?: string;
}

export interface ParsedDocument {
  text: string;
  label: string;
  fileType: 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'image';
  sections?: SlideOrPage[];
}

export interface Chunk {
  text: string;
  sourceLabel: string;
  chunkIndex: number;
  tokenCount: number;
}
