import React, { useState, useEffect } from 'react';
import {
  LLMEngineMode,
  ModelInitProgress,
  ParsedDocument,
  RawFlashcard,
  Deck,
  GenerationConfig,
} from './types';
import {
  initializeEngine,
  generateCardsForChunk,
  isWebGPUSupported,
  getCurrentEngineMode,
} from './llm/engine';
import { createChunks } from './processing/chunker';
import { deduplicateCards } from './processing/dedupe';
import { deckStore } from './store/deckStore';

import { FileUpload } from './components/FileUpload';
import { UploadModal } from './components/UploadModal';
import { ModelLoadProgress } from './components/ModelLoadProgress';
import { DeckReview } from './components/DeckReview';
import { FlashcardStudy } from './components/FlashcardStudy';
import { QuizMode } from './components/QuizMode';
import { DeckList } from './components/DeckList';

import { Sparkles, BrainCircuit, BookOpen, Layers, RefreshCw, FileUp, PlusCircle } from 'lucide-react';

type AppView = 'home' | 'review' | 'study' | 'quiz';

export default function App() {
  const [engineMode, setEngineModeState] = useState<LLMEngineMode>('web-llm');
  const [initProgress, setInitProgress] = useState<ModelInitProgress>({
    progress: 0,
    text: 'Checking WebGPU engine compatibility...',
    status: 'idle',
  });

  const [hasWebGPU] = useState<boolean>(() => isWebGPUSupported());

  // App Navigation & State
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [decks, setDecks] = useState<Deck[]>(() => deckStore.getDecks());
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{
    currentChunk: number;
    totalChunks: number;
    statusText: string;
  } | null>(null);

  // Pending generated cards for review
  const [reviewCardPool, setReviewCardPool] = useState<{
    cards: (RawFlashcard & { sourceLabel: string; chunkIndex?: number; sourceSnippet?: string })[];
    sourceFileName: string;
    sourceFileType: string;
    editingDeckId?: string;
  } | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  // Initialize engine on mount
  useEffect(() => {
    // Default to Server AI mode (Gemini 3.6 Flash) for reliable generation
    setEngineModeState('gemini-server');
    initializeEngine('gemini-server', setInitProgress);
  }, []);

  const handleModeChange = async (newMode: LLMEngineMode) => {
    setEngineModeState(newMode);
    await initializeEngine(newMode, setInitProgress);
  };

  const handleRetryWebLLM = async () => {
    setEngineModeState('web-llm');
    await initializeEngine('web-llm', setInitProgress);
  };

  // Main Pipeline: Document Upload -> Chunker -> LLM Prompt per chunk -> Dedupe -> Review/Study
  const handleDocumentParsed = async (
    doc: ParsedDocument,
    config?: GenerationConfig
  ) => {
    setIsGenerating(true);
    setGenerationProgress({
      currentChunk: 0,
      totalChunks: 1,
      statusText: 'Chunking study material...',
    });

    try {
      // 1. Create topic chunks
      const chunks = createChunks(doc);
      const generatedCardsPool: (RawFlashcard & {
        sourceLabel: string;
        chunkIndex?: number;
        sourceSnippet?: string;
      })[] = [];

      // 2. Generate flashcards per chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];

        // Add small pacing delay between chunk requests in Gemini mode
        if (i > 0 && engineMode === 'gemini-server') {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }

        setGenerationProgress({
          currentChunk: i + 1,
          totalChunks: chunks.length,
          statusText: `Generating flashcards for chunk ${i + 1} of ${chunks.length} (${chunk.sourceLabel})...`,
        });

        try {
          const chunkCards = await generateCardsForChunk(
            chunk.text,
            chunk.sourceLabel,
            engineMode,
            config
          );

          chunkCards.forEach((card) => {
            generatedCardsPool.push({
              ...card,
              sourceLabel: chunk.sourceLabel,
              chunkIndex: chunk.chunkIndex,
              sourceSnippet: chunk.text,
            });
          });
        } catch (chunkErr) {
          console.error(`Error generating cards for chunk ${i}:`, chunkErr);
        }
      }

      if (generatedCardsPool.length === 0) {
        throw new Error('Could not generate flashcards from this text material. Please try another chunk or topic.');
      }

      // 3. Deduplicate near-duplicate flashcards across chunks
      setGenerationProgress({
        currentChunk: chunks.length,
        totalChunks: chunks.length,
        statusText: 'Deduplicating cards & preparing review...',
      });

      const uniqueCards = deduplicateCards(generatedCardsPool);

      setReviewCardPool({
        cards: uniqueCards,
        sourceFileName: doc.label,
        sourceFileType: doc.fileType,
      });

      setCurrentView('review');
    } catch (err: any) {
      setAppError(`Generation failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  };

  // Save reviewed deck to store (or update existing)
  const handleSaveDeck = (
    title: string,
    description: string,
    acceptedCards: (RawFlashcard & { sourceLabel: string; chunkIndex?: number; sourceSnippet?: string })[]
  ) => {
    if (!reviewCardPool) return;

    if (reviewCardPool.editingDeckId) {
      const existingDeck = deckStore.getDeck(reviewCardPool.editingDeckId);
      if (existingDeck) {
        existingDeck.title = title;
        existingDeck.description = description;
        const now = new Date().toISOString();
        existingDeck.cards = acceptedCards.map((c, idx) => ({
          ...c,
          id: (c as any).id || `card_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
          status: 'accepted',
          interval: (c as any).interval || 0,
          easeFactor: (c as any).easeFactor || 2.5,
          repetitions: (c as any).repetitions || 0,
          dueDate: (c as any).dueDate || now,
          history: (c as any).history || [],
          tags: [c.type, c.difficulty],
        }));
        const updated = deckStore.saveDeck(existingDeck);
        setDecks(deckStore.getDecks());
        setActiveDeck(updated);
      }
    } else {
      const newDeck = deckStore.createDeckFromRawCards(
        title,
        description,
        reviewCardPool.sourceFileName,
        reviewCardPool.sourceFileType,
        acceptedCards
      );

      setDecks(deckStore.getDecks());
      setActiveDeck(newDeck);
    }

    setReviewCardPool(null);
    setCurrentView('home');
  };

  const handleEditDeck = (deck: Deck) => {
    setReviewCardPool({
      cards: deck.cards,
      sourceFileName: deck.sourceFileName || 'Deck Notes',
      sourceFileType: deck.sourceFileType || 'txt',
      editingDeckId: deck.id,
    });
    setCurrentView('review');
  };

  const refreshDecksList = () => {
    setDecks(deckStore.getDecks());
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b-2 border-[#141414] bg-[#F1F0ED] sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div
            onClick={() => setCurrentView('home')}
            className="cursor-pointer flex items-center gap-2 group"
          >
            <div className="bg-[#141414] text-[#E4E3E0] px-2.5 py-1 font-mono text-xs font-bold tracking-tighter uppercase group-hover:bg-zinc-800 transition-colors">
              FLASH_GEN v1.0.2
            </div>
            <h1 className="font-serif italic text-lg sm:text-xl font-normal text-[#141414]">
              Notes-to-Flashcards
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 font-mono">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="px-3 py-1 bg-[#FFD700] text-[#141414] border border-[#141414] text-[11px] font-bold uppercase hover:bg-yellow-400 flex items-center gap-1.5 shadow-[2px_2px_0px_#141414] transition-all"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Upload Notes
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className={`px-3 py-1 border border-[#141414] text-[11px] uppercase font-bold transition-all flex items-center gap-1.5 ${
              currentView === 'home'
                ? 'bg-[#141414] text-[#E4E3E0]'
                : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            My Decks ({decks.length})
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5">
        {appError && (
          <div className="mb-4 bg-[#FF4444] text-white p-3 border-2 border-[#141414] font-mono text-xs font-bold flex items-center justify-between">
            <span>{appError}</span>
            <button
              type="button"
              onClick={() => setAppError(null)}
              className="text-white hover:underline text-xs"
            >
              ✕
            </button>
          </div>
        )}

        {/* Model Engine Progress Banner */}
        <ModelLoadProgress
          progressInfo={initProgress}
          engineMode={engineMode}
          onModeChange={handleModeChange}
          onRetryWebLLM={handleRetryWebLLM}
          isWebGPUSupported={hasWebGPU}
        />

        {/* View Switching Logic */}
        {currentView === 'home' && (
          <div className="space-y-6">
            {/* Active Generation Indicator */}
            {isGenerating && generationProgress && (
              <div className="border-2 border-[#141414] bg-[#F1F0ED] p-5 text-center space-y-3 font-mono">
                <div className="flex items-center justify-center gap-2 text-[#141414] font-bold text-xs uppercase tracking-wider">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#141414]" />
                  {generationProgress.statusText}
                </div>
                <div className="w-full bg-[#D1D0CB] h-2 rounded-none overflow-hidden max-w-md mx-auto border border-[#141414]">
                  <div
                    className="bg-[#141414] h-full transition-all duration-300"
                    style={{
                      width: `${
                        (generationProgress.currentChunk /
                          Math.max(generationProgress.totalChunks, 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
                <p className="text-[10px] text-zinc-600 uppercase">
                  Chunk {generationProgress.currentChunk} / {generationProgress.totalChunks} • Schema Validation & Deduplication
                </p>
              </div>
            )}

            {/* Decks Collection */}
            <DeckList
              decks={decks}
              onSelectStudy={(deck) => {
                setActiveDeck(deck);
                setCurrentView('study');
              }}
              onSelectQuiz={(deck) => {
                setActiveDeck(deck);
                setCurrentView('quiz');
              }}
              onEditDeck={handleEditDeck}
              onDeckDeleted={refreshDecksList}
              onDeckImported={(imported) => {
                refreshDecksList();
                setActiveDeck(imported);
              }}
            />
          </div>
        )}

        {/* Deck Review View */}
        {currentView === 'review' && reviewCardPool && (
          <DeckReview
            initialCards={reviewCardPool.cards}
            sourceFileName={reviewCardPool.sourceFileName}
            sourceFileType={reviewCardPool.sourceFileType}
            onSaveDeck={handleSaveDeck}
            onCancel={() => {
              setReviewCardPool(null);
              setCurrentView('home');
            }}
          />
        )}

        {/* Study Mode View */}
        {currentView === 'study' && activeDeck && (
          <FlashcardStudy
            deck={activeDeck}
            onBack={() => setCurrentView('home')}
          />
        )}

        {/* Quiz Mode View */}
        {currentView === 'quiz' && activeDeck && (
          <QuizMode deck={activeDeck} onBack={() => setCurrentView('home')} />
        )}
      </main>

      {/* Upload Modal Dialog */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onGenerate={handleDocumentParsed}
        isProcessing={isGenerating}
        onNavigateAfterGenerate={(targetView) => {
          if (targetView === 'review') {
            setCurrentView('review');
          } else if (targetView === 'study' && activeDeck) {
            setCurrentView('study');
          } else if (targetView === 'quiz' && activeDeck) {
            setCurrentView('quiz');
          } else {
            setCurrentView('home');
          }
        }}
      />

      {/* High Density Theme Footer */}
      <footer className="h-10 bg-[#141414] text-[#E4E3E0] flex items-center justify-between px-4 sm:px-6 font-mono text-[10px] uppercase border-t-2 border-[#141414]">
        <div className="flex gap-4 sm:gap-8">
          <span>SYSTEM_STATUS: READY</span>
          <span className="hidden sm:inline">ENGINE: {engineMode}</span>
        </div>
        <div className="flex gap-4">
          <span>Notes-to-Flashcards AI v1.0</span>
        </div>
      </footer>
    </div>
  );
}
