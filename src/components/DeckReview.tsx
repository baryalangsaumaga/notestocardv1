import React, { useState } from 'react';
import { Flashcard, FlashcardDifficulty, FlashcardType, CardStatus, RawFlashcard } from '../types';
import { Check, X, Edit3, Bookmark, Save, Trash2, CheckCircle2, RotateCcw, AlertCircle, FileText } from 'lucide-react';
import { SourceViewerModal } from './SourceViewerModal';

interface Props {
  initialCards: (RawFlashcard & { sourceLabel: string; chunkIndex?: number; sourceSnippet?: string })[];
  sourceFileName: string;
  sourceFileType: string;
  onSaveDeck: (
    title: string,
    description: string,
    acceptedCards: (RawFlashcard & { sourceLabel: string; chunkIndex?: number; sourceSnippet?: string })[]
  ) => void;
  onCancel: () => void;
}

interface ReviewCardItem extends RawFlashcard {
  id: string;
  sourceLabel: string;
  sourceSnippet?: string;
  chunkIndex?: number;
  status: CardStatus;
  isEditing: boolean;
}

export const DeckReview: React.FC<Props> = ({
  initialCards,
  sourceFileName,
  sourceFileType,
  onSaveDeck,
  onCancel,
}) => {
  const [deckTitle, setDeckTitle] = useState(
    sourceFileName.replace(/\.[^/.]+$/, '') || 'Study Flashcards'
  );
  const [deckDescription, setDeckDescription] = useState(
    `Auto-generated flashcards from ${sourceFileName}`
  );

  const [cards, setCards] = useState<ReviewCardItem[]>(() =>
    initialCards.map((c, idx) => ({
      ...c,
      id: `card_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      status: 'pending',
      isEditing: false,
    }))
  );

  // Filters & Sorting
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'original' | 'difficulty-asc' | 'difficulty-desc' | 'type'
  >('original');

  // Source viewer modal state
  const [activeSourceModal, setActiveSourceModal] = useState<{
    label: string;
    text?: string;
    question?: string;
  } | null>(null);

  // Card update helpers
  const updateCardStatus = (id: string, status: CardStatus) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c))
    );
  };

  const toggleEditCard = (id: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isEditing: !c.isEditing } : c))
    );
  };

  const updateCardContent = (
    id: string,
    field: 'question' | 'answer' | 'type' | 'difficulty',
    value: string
  ) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const deleteCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const bulkSetStatus = (status: CardStatus) => {
    setCards((prev) => prev.map((c) => ({ ...c, status })));
  };

  // Filtered & Sorted list
  const filteredCards = cards
    .filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (difficultyFilter !== 'all' && c.difficulty !== difficultyFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'difficulty-asc') {
        const order: Record<FlashcardDifficulty, number> = { easy: 1, medium: 2, hard: 3 };
        return order[a.difficulty] - order[b.difficulty];
      }
      if (sortBy === 'difficulty-desc') {
        const order: Record<FlashcardDifficulty, number> = { easy: 1, medium: 2, hard: 3 };
        return order[b.difficulty] - order[a.difficulty];
      }
      if (sortBy === 'type') {
        const order: Record<FlashcardType, number> = { recall: 1, application: 2, misconception: 3 };
        return order[a.type] - order[b.type];
      }
      return 0;
    });

  const acceptedCount = cards.filter((c) => c.status === 'accepted').length;
  const pendingCount = cards.filter((c) => c.status === 'pending').length;
  const rejectedCount = cards.filter((c) => c.status === 'rejected').length;

  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = () => {
    setSaveError(null);
    // If cards are still pending, accept all pending by default on save
    const finalCards = cards
      .filter((c) => c.status === 'accepted' || c.status === 'pending')
      .map(({ id, isEditing, status, ...rest }) => rest);

    if (finalCards.length === 0) {
      setSaveError('Please accept at least 1 flashcard before saving the deck.');
      return;
    }

    onSaveDeck(deckTitle, deckDescription, finalCards);
  };

  const getTypeBadgeColor = (type: FlashcardType) => {
    switch (type) {
      case 'recall':
        return 'bg-white text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
      case 'application':
        return 'bg-[#EBE9E4] text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
      case 'misconception':
        return 'bg-[#141414] text-[#E4E3E0] border border-[#141414] font-mono text-[9px] font-bold uppercase';
      default:
        return 'bg-white text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
    }
  };

  const getDifficultyBadgeColor = (diff: FlashcardDifficulty) => {
    switch (diff) {
      case 'easy':
        return 'bg-[#99FF99] text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
      case 'medium':
        return 'bg-[#FFD700] text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
      case 'hard':
        return 'bg-[#FF4444] text-white border border-[#141414] font-mono text-[9px] font-bold uppercase';
      default:
        return 'bg-white text-[#141414] border border-[#141414] font-mono text-[9px] font-bold uppercase';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-[#F1F0ED] border-2 border-[#141414] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#141414]">
          <div>
            <span className="text-[10px] font-mono font-bold text-[#141414] uppercase tracking-wider bg-[#FFD700] border border-[#141414] px-2 py-0.5">
              Step 2: Deck Review & Verification
            </span>
            <h1 className="text-lg font-bold text-[#141414] uppercase tracking-tight font-mono mt-2">
              Review Generated Flashcards
            </h1>
            <p className="text-xs text-zinc-600 font-mono mt-0.5">
              Verify questions & answers, edit inline, accept or discard before saving.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-1.5 bg-white border border-[#141414] text-[#141414] text-xs font-bold uppercase hover:bg-[#EBE9E4] transition-all"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase hover:bg-zinc-800 flex items-center gap-1.5 transition-all"
            >
              <Save className="w-4 h-4" />
              Approve & Export ({acceptedCount + pendingCount})
            </button>
          </div>
        </div>

        {saveError && (
          <div className="mt-3 bg-[#FF4444] text-white p-2.5 text-xs font-mono font-bold flex items-center justify-between">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError(null)}
              className="text-white hover:underline text-xs"
            >
              ✕
            </button>
          </div>
        )}

        {/* Deck Title & Description Edit */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 font-mono">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#141414] mb-1">
              Deck Title
            </label>
            <input
              type="text"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-[#141414] text-xs font-bold text-[#141414] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#141414] mb-1">
              Description / Metadata
            </label>
            <input
              type="text"
              value={deckDescription}
              onChange={(e) => setDeckDescription(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-[#141414] text-xs font-medium text-[#141414] focus:outline-none"
            />
          </div>
        </div>

        {/* Bulk Action & Stat Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-[#141414] font-mono">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 bg-[#99FF99] border border-[#141414] text-[#141414] font-bold uppercase text-[10px]">
              {acceptedCount} Accepted
            </span>
            <span className="px-2.5 py-0.5 bg-[#FFD700] border border-[#141414] text-[#141414] font-bold uppercase text-[10px]">
              {pendingCount} Pending
            </span>
            <span className="px-2.5 py-0.5 bg-[#FF4444] border border-[#141414] text-white font-bold uppercase text-[10px]">
              {rejectedCount} Rejected
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-bold uppercase">
            <button
              type="button"
              onClick={() => bulkSetStatus('accepted')}
              className="px-3 py-1 bg-white border border-[#141414] hover:bg-[#99FF99] transition-colors flex items-center gap-1"
            >
              <Check className="w-3 h-3 text-[#141414]" />
              Accept All
            </button>
            <button
              type="button"
              onClick={() => bulkSetStatus('rejected')}
              className="px-3 py-1 bg-white border border-[#141414] hover:bg-[#FF4444] hover:text-white transition-colors flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              Reject All
            </button>
            <button
              type="button"
              onClick={() => bulkSetStatus('pending')}
              className="px-3 py-1 bg-white border border-[#141414] hover:bg-[#EBE9E4] transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset All
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F1F0ED] border-2 border-[#141414] p-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[#141414] font-bold mr-1.5 uppercase text-[10px]">Type:</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-white border border-[#141414] px-2 py-1 text-[11px] font-bold uppercase focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="recall">Recall</option>
              <option value="application">Application</option>
              <option value="misconception">Misconception</option>
            </select>
          </div>

          <div>
            <label className="text-[#141414] font-bold mr-1.5 uppercase text-[10px]">Difficulty:</label>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="bg-white border border-[#141414] px-2 py-1 text-[11px] font-bold uppercase focus:outline-none"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="text-[#141414] font-bold mr-1.5 uppercase text-[10px]">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#141414] px-2 py-1 text-[11px] font-bold uppercase focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="accepted">Accepted</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="text-[#141414] font-bold mr-1.5 uppercase text-[10px]">Sort By:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white border border-[#141414] px-2 py-1 text-[11px] font-bold uppercase focus:outline-none"
            >
              <option value="original">Original Order</option>
              <option value="difficulty-asc">Easy → Hard</option>
              <option value="difficulty-desc">Hard → Easy</option>
              <option value="type">By Card Type</option>
            </select>
          </div>
        </div>

        <div className="text-[10px] font-bold uppercase text-zinc-600">
          Showing {filteredCards.length} of {cards.length} cards
        </div>
      </div>

      {/* Flashcard Review Cards List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredCards.map((card, idx) => (
          <div
            key={card.id}
            className={`border-2 border-[#141414] p-4 transition-all ${
              card.status === 'accepted'
                ? 'bg-[#99FF99]/20'
                : card.status === 'rejected'
                ? 'bg-zinc-200 opacity-50'
                : 'bg-[#F1F0ED]'
            }`}
          >
            {/* Card Header Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#141414] mb-3 font-mono">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#141414] opacity-50 italic">
                  Q#{idx + 1}
                </span>

                <span className={getTypeBadgeColor(card.type)}>
                  {card.type.toUpperCase()}
                </span>

                <span className={getDifficultyBadgeColor(card.difficulty)}>
                  {card.difficulty.toUpperCase()}
                </span>

                {/* Source Label Badge */}
                <button
                  type="button"
                  onClick={() =>
                    setActiveSourceModal({
                      label: card.sourceLabel,
                      text: card.sourceSnippet,
                      question: card.question,
                    })
                  }
                  className="text-[9px] font-mono font-bold uppercase text-[#141414] bg-white border border-[#141414] px-2 py-0.5 flex items-center gap-1 hover:bg-[#EBE9E4]"
                >
                  <Bookmark className="w-3 h-3 text-[#141414]" />
                  {card.sourceLabel || 'Source'}
                </button>
              </div>

              {/* Status & Edit Controls */}
              <div className="flex items-center gap-1.5 font-mono">
                <button
                  type="button"
                  onClick={() => toggleEditCard(card.id)}
                  className="w-7 h-7 border border-[#141414] bg-white hover:bg-[#FFD700] flex items-center justify-center text-xs transition-colors"
                  title="Edit question / answer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#141414]" />
                </button>

                <button
                  type="button"
                  onClick={() => deleteCard(card.id)}
                  className="w-7 h-7 border border-[#141414] bg-white hover:bg-[#FF4444] hover:text-white flex items-center justify-center text-xs transition-colors"
                  title="Delete card permanently"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <div className="h-4 w-px bg-[#141414] mx-1"></div>

                <button
                  type="button"
                  onClick={() => updateCardStatus(card.id, 'accepted')}
                  className={`px-3 py-1 border border-[#141414] text-[10px] font-bold uppercase transition-all ${
                    card.status === 'accepted'
                      ? 'bg-[#141414] text-[#E4E3E0]'
                      : 'bg-white text-[#141414] hover:bg-[#99FF99]'
                  }`}
                >
                  ✓ Accept
                </button>

                <button
                  type="button"
                  onClick={() => updateCardStatus(card.id, 'rejected')}
                  className={`px-3 py-1 border border-[#141414] text-[10px] font-bold uppercase transition-all ${
                    card.status === 'rejected'
                      ? 'bg-[#FF4444] text-white'
                      : 'bg-white text-[#141414] hover:bg-[#FF4444]/20'
                  }`}
                >
                  ✕ Reject
                </button>
              </div>
            </div>

            {/* Editing view vs Normal view */}
            {card.isEditing ? (
              <div className="space-y-3 bg-white p-4 border border-[#141414] font-mono">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#141414] mb-1">
                    Question
                  </label>
                  <input
                    type="text"
                    value={card.question}
                    onChange={(e) => updateCardContent(card.id, 'question', e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-[#141414] text-xs font-bold text-[#141414]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#141414] mb-1">
                    Answer
                  </label>
                  <textarea
                    rows={2}
                    value={card.answer}
                    onChange={(e) => updateCardContent(card.id, 'answer', e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-[#141414] text-xs text-[#141414]"
                  />
                </div>

                <div className="flex gap-4">
                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#141414] mb-1">
                      Type
                    </label>
                    <select
                      value={card.type}
                      onChange={(e) =>
                        updateCardContent(card.id, 'type', e.target.value)
                      }
                      className="bg-white border border-[#141414] px-2 py-1 text-xs"
                    >
                      <option value="recall">Recall</option>
                      <option value="application">Application</option>
                      <option value="misconception">Misconception</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase text-[#141414] mb-1">
                      Difficulty
                    </label>
                    <select
                      value={card.difficulty}
                      onChange={(e) =>
                        updateCardContent(card.id, 'difficulty', e.target.value)
                      }
                      className="bg-white border border-[#141414] px-2 py-1 text-xs"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div className="ml-auto self-end">
                    <button
                      type="button"
                      onClick={() => toggleEditCard(card.id)}
                      className="px-3 py-1 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase"
                    >
                      Done Editing
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-sm font-bold text-[#141414] leading-relaxed">
                  {card.question}
                </div>
                <div className="p-3 bg-white border border-[#141414] border-dashed text-xs leading-relaxed italic text-zinc-800">
                  {card.answer}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Source Modal */}
      {activeSourceModal && (
        <SourceViewerModal
          isOpen={!!activeSourceModal}
          onClose={() => setActiveSourceModal(null)}
          sourceLabel={activeSourceModal.label}
          sourceText={activeSourceModal.text}
          questionText={activeSourceModal.question}
        />
      )}
    </div>
  );
};
