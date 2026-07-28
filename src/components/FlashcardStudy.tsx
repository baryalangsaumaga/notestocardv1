import React, { useState, useEffect, useMemo } from 'react';
import { Deck, Flashcard, FlashcardDifficulty, FlashcardType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCcw,
  Volume2,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Award,
  Bookmark,
  Eye,
  Filter,
  ArrowUpDown,
  History,
  Check,
  Layers,
  Trash2,
} from 'lucide-react';
import { deckStore } from '../store/deckStore';

interface Props {
  deck: Deck;
  onBack: () => void;
}

interface StudySessionState {
  reviewedCardIds: string[];
  currentIndex: number;
  lastStudied: string;
}

export const FlashcardStudy: React.FC<Props> = ({ deck, onBack }) => {
  // Session storage key
  const storageKey = `study_session_${deck.id}`;

  // Filtering and Sorting state
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    'all' | FlashcardDifficulty
  >('all');
  const [selectedType, setSelectedType] = useState<'all' | FlashcardType>('all');
  const [sortOrder, setSortOrder] = useState<
    'original' | 'difficulty-asc' | 'difficulty-desc' | 'type'
  >('original');

  // Load session from local storage
  const [session, setSession] = useState<StudySessionState>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not read saved study session:', e);
    }
    return { reviewedCardIds: [], currentIndex: 0, lastStudied: new Date().toISOString() };
  });

  // Calculate filtered and sorted cards
  const activeCards = useMemo(() => {
    let result = [...deck.cards];

    // Filter by difficulty
    if (selectedDifficulty !== 'all') {
      result = result.filter((c) => c.difficulty === selectedDifficulty);
    }

    // Filter by card type
    if (selectedType !== 'all') {
      result = result.filter((c) => c.type === selectedType);
    }

    // Sort cards
    if (sortOrder === 'difficulty-asc') {
      const order: Record<FlashcardDifficulty, number> = { easy: 1, medium: 2, hard: 3 };
      result.sort((a, b) => order[a.difficulty] - order[b.difficulty]);
    } else if (sortOrder === 'difficulty-desc') {
      const order: Record<FlashcardDifficulty, number> = { easy: 1, medium: 2, hard: 3 };
      result.sort((a, b) => order[b.difficulty] - order[a.difficulty]);
    } else if (sortOrder === 'type') {
      const order: Record<FlashcardType, number> = { recall: 1, application: 2, misconception: 3 };
      result.sort((a, b) => order[a.type] - order[b.type]);
    }

    return result;
  }, [deck.cards, selectedDifficulty, selectedType, sortOrder]);

  const [currentIndex, setCurrentIndex] = useState(() => {
    return Math.min(session.currentIndex, Math.max(0, activeCards.length - 1));
  });

  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Sync index if activeCards changes
  useEffect(() => {
    if (currentIndex >= activeCards.length) {
      setCurrentIndex(Math.max(0, activeCards.length - 1));
    }
  }, [activeCards.length]);

  // Save session state on change
  const saveSessionState = (newReviewedIds: string[], nextIndex: number) => {
    const newSessionState: StudySessionState = {
      reviewedCardIds: Array.from(new Set(newReviewedIds)),
      currentIndex: nextIndex,
      lastStudied: new Date().toISOString(),
    };
    setSession(newSessionState);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newSessionState));
    } catch (e) {
      console.warn('Could not save study session:', e);
    }
  };

  const currentCard = activeCards[currentIndex];

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (sessionCompleted || !currentCard) return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isFlipped) {
        if (e.key === '1') handleRating(1);
        else if (e.key === '2') handleRating(2);
        else if (e.key === '3') handleRating(3);
        else if (e.key === '4') handleRating(4);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, currentIndex, sessionCompleted, currentCard]);

  // Handle rating with SM-2 Spaced Repetition update
  const handleRating = (rating: number) => {
    if (!currentCard) return;

    // Save SM-2 review state in store
    deckStore.recordCardReview(deck.id, currentCard.id, rating);

    const updatedReviewed = [...session.reviewedCardIds, currentCard.id];
    setIsFlipped(false);

    if (currentIndex + 1 < activeCards.length) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      saveSessionState(updatedReviewed, nextIndex);
    } else {
      setSessionCompleted(true);
      saveSessionState(updatedReviewed, 0);
    }
  };

  // Text-to-Speech
  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const [showCardDeleteModal, setShowCardDeleteModal] = useState(false);

  const restartStudySession = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setSessionCompleted(false);
    saveSessionState([], 0);
  };

  const handleDeleteCurrentCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentCard) return;
    setShowCardDeleteModal(true);
  };

  const confirmDeleteCurrentCard = () => {
    if (!currentCard) return;
    const cardIdToDelete = currentCard.id;
    deckStore.deleteCardFromDeck(deck.id, cardIdToDelete);

    // Mutate local deck cards array
    deck.cards = deck.cards.filter((c) => c.id !== cardIdToDelete);

    setShowCardDeleteModal(false);
    setIsFlipped(false);
    if (deck.cards.length === 0) {
      onBack();
    } else {
      setCurrentIndex((prev) => Math.min(prev, Math.max(0, deck.cards.length - 1)));
    }
  };

  // Calculation of progress for remaining / reviewed cards
  const totalDeckCards = deck.cards.length;
  const reviewedInDeck = session.reviewedCardIds.filter((id) =>
    deck.cards.some((c) => c.id === id)
  ).length;
  const remainingInDeck = Math.max(0, totalDeckCards - reviewedInDeck);
  const deckProgressPercent =
    totalDeckCards > 0 ? Math.round((reviewedInDeck / totalDeckCards) * 100) : 0;

  if (!currentCard || activeCards.length === 0) {
    return (
      <div className="bg-[#F1F0ED] border-2 border-[#141414] p-8 text-center max-w-lg mx-auto my-12 font-mono">
        <h3 className="text-xs font-bold uppercase text-[#141414]">No Cards Match Filter</h3>
        <p className="text-[11px] text-zinc-600 mt-2 uppercase">
          No flashcards match your current difficulty ({selectedDifficulty}) or type filter ({selectedType}).
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('all');
              setSelectedType('all');
            }}
            className="px-3 py-1.5 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase"
          >
            Reset Filters
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] text-xs font-bold uppercase"
          >
            Back to Decks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 font-mono">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-[#141414]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] px-2.5 py-1 border border-[#141414] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-center">
          <h2 className="text-xs font-bold uppercase text-[#141414] tracking-tight">{deck.title}</h2>
          <span className="text-[10px] text-zinc-600 uppercase font-bold">
            Card {currentIndex + 1} / {activeCards.length} (Filtered)
          </span>
        </div>

        <button
          type="button"
          onClick={restartStudySession}
          className="p-1 text-[#141414] border border-[#141414] bg-white hover:bg-[#EBE9E4] transition-colors"
          title="Reset Study Progress"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Persistent Session Progress Bar & Tracker */}
      <div className="bg-white border-2 border-[#141414] p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#141414]">
          <span className="flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[#141414]" />
            Session Progress: {deckProgressPercent}% Complete
          </span>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="bg-[#99FF99] px-2 py-0.5 border border-[#141414]">
              Reviewed: {reviewedInDeck}
            </span>
            <span className="bg-[#FFD700] px-2 py-0.5 border border-[#141414]">
              Remaining: {remainingInDeck}
            </span>
            <span className="bg-[#141414] text-[#E4E3E0] px-2 py-0.5">
              Total: {totalDeckCards}
            </span>
          </div>
        </div>

        {/* Visual Bar */}
        <div className="w-full bg-[#D1D0CB] h-2.5 border border-[#141414] overflow-hidden">
          <div
            className="bg-[#141414] h-full transition-all duration-300"
            style={{ width: `${deckProgressPercent}%` }}
          />
        </div>
      </div>

      {/* Controls Bar: Difficulty Filtering & Ordering */}
      <div className="bg-[#F1F0ED] border border-[#141414] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Difficulty Selector */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold uppercase flex items-center gap-1 text-[#141414]">
            <Filter className="w-3 h-3" /> Difficulty:
          </span>
          {(['all', 'easy', 'medium', 'hard'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setSelectedDifficulty(diff)}
              className={`px-2.5 py-0.5 text-[10px] font-bold uppercase border border-[#141414] transition-all ${
                selectedDifficulty === diff
                  ? 'bg-[#141414] text-[#E4E3E0]'
                  : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {/* Sort Order Selector */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase flex items-center gap-1 text-[#141414]">
            <ArrowUpDown className="w-3 h-3" /> Sort:
          </span>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            className="bg-white border border-[#141414] text-[10px] font-bold uppercase px-2 py-1 text-[#141414] focus:outline-none"
          >
            <option value="original">Original Order</option>
            <option value="difficulty-asc">Easy → Hard</option>
            <option value="difficulty-desc">Hard → Easy</option>
            <option value="type">By Card Type</option>
          </select>
        </div>
      </div>

      {!sessionCompleted ? (
        <div>
          {/* Flashcard Component */}
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="cursor-pointer perspective-1000 my-2 min-h-[320px] sm:min-h-[360px]"
          >
            <motion.div
              className="relative w-full h-full border-2 border-[#141414] bg-[#F1F0ED] p-6 flex flex-col justify-between transition-all shadow-[4px_4px_0px_#141414]"
              initial={false}
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
            >
              {/* FRONT SIDE (Question) */}
              <div
                className={`flex flex-col justify-between h-full w-full ${
                  isFlipped ? 'invisible pointer-events-none absolute inset-0 p-6' : ''
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#141414]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 border border-[#141414] uppercase ${
                        currentCard.type === 'recall'
                          ? 'bg-white text-[#141414]'
                          : currentCard.type === 'application'
                          ? 'bg-[#FFD700] text-[#141414]'
                          : 'bg-[#141414] text-[#E4E3E0]'
                      }`}
                    >
                      {currentCard.type}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 border border-[#141414] uppercase ${
                        currentCard.difficulty === 'easy'
                          ? 'bg-[#99FF99] text-[#141414]'
                          : currentCard.difficulty === 'medium'
                          ? 'bg-[#FFD700] text-[#141414]'
                          : 'bg-[#FF4444] text-white'
                      }`}
                    >
                      {currentCard.difficulty}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(currentCard.question);
                      }}
                      className={`p-1 border border-[#141414] transition-colors ${
                        isSpeaking ? 'bg-[#141414] text-[#E4E3E0]' : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
                      }`}
                      title="Read Question Aloud"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteCurrentCard}
                      className="p-1 border border-[#141414] bg-white text-[#141414] hover:bg-[#FF4444] hover:text-white transition-colors"
                      title="Delete card from deck"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="my-8 text-center">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">
                    QUESTION
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#141414] leading-relaxed px-2 font-serif">
                    {currentCard.question}
                  </h3>
                </div>

                <div className="pt-3 border-t border-[#141414] flex items-center justify-between text-[10px] uppercase font-bold text-zinc-600">
                  <span className="flex items-center gap-1 truncate max-w-[200px]">
                    <Bookmark className="w-3.5 h-3.5 text-[#141414] shrink-0" />
                    {currentCard.sourceLabel}
                  </span>
                  <span className="flex items-center gap-1 text-[#141414] bg-[#FFD700] px-2 py-0.5 border border-[#141414]">
                    <Eye className="w-3.5 h-3.5" />
                    SPACE / CLICK TO REVEAL
                  </span>
                </div>
              </div>

              {/* BACK SIDE (Answer) */}
              <div
                className={`flex flex-col justify-between h-full w-full ${
                  !isFlipped ? 'invisible pointer-events-none absolute inset-0 p-6' : ''
                }`}
                style={{ transform: 'rotateY(180deg)' }}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#141414]">
                  <span className="text-[9px] font-bold text-[#141414] uppercase bg-[#99FF99] border border-[#141414] px-2 py-0.5">
                    ANSWER REVEALED
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(currentCard.answer);
                    }}
                    className={`p-1 border border-[#141414] transition-colors ${
                      isSpeaking ? 'bg-[#141414] text-[#E4E3E0]' : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
                    }`}
                    title="Read Answer Aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="my-6">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">
                    ANSWER & EXPLANATION
                  </span>
                  <p className="text-sm sm:text-base font-semibold text-[#141414] leading-relaxed bg-white p-4 border-2 border-[#141414]">
                    {currentCard.answer}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#141414] flex items-center justify-between text-[10px] uppercase font-bold text-zinc-600">
                  <span>Rate recall accuracy:</span>
                  <span className="font-mono text-[#141414]">Keys 1-4</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Rating Control Buttons (SM-2 Spaced Repetition) */}
          {isFlipped ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 font-mono">
              <button
                type="button"
                onClick={() => handleRating(1)}
                className="py-2.5 px-3 bg-[#FF4444] text-white border-2 border-[#141414] flex flex-col items-center hover:opacity-90 transition-opacity"
              >
                <span className="text-xs font-bold uppercase">1. Again</span>
                <span className="text-[9px] uppercase font-semibold mt-0.5">&lt;1 Day</span>
              </button>

              <button
                type="button"
                onClick={() => handleRating(2)}
                className="py-2.5 px-3 bg-[#FFD700] text-[#141414] border-2 border-[#141414] flex flex-col items-center hover:opacity-90 transition-opacity"
              >
                <span className="text-xs font-bold uppercase">2. Hard</span>
                <span className="text-[9px] uppercase font-semibold mt-0.5">+1 Day</span>
              </button>

              <button
                type="button"
                onClick={() => handleRating(3)}
                className="py-2.5 px-3 bg-[#99FF99] text-[#141414] border-2 border-[#141414] flex flex-col items-center hover:opacity-90 transition-opacity"
              >
                <span className="text-xs font-bold uppercase">3. Good</span>
                <span className="text-[9px] uppercase font-semibold mt-0.5">+3 Days</span>
              </button>

              <button
                type="button"
                onClick={() => handleRating(4)}
                className="py-2.5 px-3 bg-white text-[#141414] border-2 border-[#141414] flex flex-col items-center hover:bg-[#EBE9E4] transition-colors"
              >
                <span className="text-xs font-bold uppercase">4. Easy</span>
                <span className="text-[9px] uppercase font-semibold mt-0.5">+7 Days</span>
              </button>
            </div>
          ) : (
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="px-6 py-2 bg-[#141414] text-[#E4E3E0] font-bold text-xs uppercase tracking-wider border-2 border-[#141414] inline-flex items-center gap-2 hover:bg-zinc-800 transition-colors"
              >
                <Eye className="w-4 h-4" />
                Flip Card (Spacebar)
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Completed Review Screen */
        <div className="bg-[#F1F0ED] border-2 border-[#141414] p-8 text-center max-w-md mx-auto my-6 font-mono">
          <div className="w-12 h-12 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mx-auto mb-3">
            <Award className="w-6 h-6" />
          </div>

          <h2 className="text-sm font-bold uppercase text-[#141414]">
            Study Session Completed!
          </h2>
          <p className="text-[11px] text-zinc-600 mt-1 uppercase">
            Reviewed all {activeCards.length} cards in this active set.
          </p>

          <div className="my-4 bg-white p-3 border border-[#141414] text-xs flex justify-around uppercase font-bold">
            <div>
              <span className="text-zinc-500 block text-[10px]">Active Cards</span>
              <span className="text-[#141414] text-sm">{activeCards.length}</span>
            </div>
            <div className="border-r border-[#141414]"></div>
            <div>
              <span className="text-zinc-500 block text-[10px]">Total Reviewed</span>
              <span className="text-[#141414] text-sm">{reviewedInDeck} / {totalDeckCards}</span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={restartStudySession}
              className="w-full py-2 bg-[#141414] text-[#E4E3E0] font-bold text-xs uppercase hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Study Session
            </button>
            <button
              type="button"
              onClick={onBack}
              className="w-full py-2 bg-white border border-[#141414] text-[#141414] font-bold text-xs uppercase hover:bg-[#EBE9E4] transition-colors"
            >
              Return to Deck List
            </button>
          </div>
        </div>
      )}

      {/* Card Delete Modal */}
      {showCardDeleteModal && currentCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/70 font-mono">
          <div className="bg-[#E4E3E0] border-2 border-[#141414] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#FF4444] font-bold text-xs uppercase pb-2 border-b-2 border-[#141414]">
              <Trash2 className="w-4 h-4" />
              <span>Delete Card Confirmation</span>
            </div>

            <p className="text-xs text-[#141414] leading-relaxed">
              Delete card <strong className="uppercase font-bold">"{currentCard.question.substring(0, 50)}..."</strong> from this deck?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#141414]">
              <button
                type="button"
                onClick={() => setShowCardDeleteModal(false)}
                className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] hover:bg-[#EBE9E4] text-xs font-bold uppercase transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCurrentCard}
                className="px-3 py-1.5 bg-[#FF4444] text-white border border-[#141414] hover:bg-red-700 text-xs font-bold uppercase flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
