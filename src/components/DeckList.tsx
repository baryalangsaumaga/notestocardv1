import React, { useState } from 'react';
import { Deck } from '../types';
import {
  BookOpen,
  Play,
  HelpCircle,
  Download,
  Upload,
  Trash2,
  Search,
  Tag,
  Layers,
  Sparkles,
  FileSpreadsheet,
  FileCode,
  FileText,
  Edit3,
} from 'lucide-react';
import { deckStore } from '../store/deckStore';

interface Props {
  decks: Deck[];
  onSelectStudy: (deck: Deck) => void;
  onSelectQuiz: (deck: Deck) => void;
  onEditDeck?: (deck: Deck) => void;
  onDeckDeleted: () => void;
  onDeckImported: (deck: Deck) => void;
}

export const DeckList: React.FC<Props> = ({
  decks,
  onSelectStudy,
  onSelectQuiz,
  onEditDeck,
  onDeckDeleted,
  onDeckImported,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [exportModalDeck, setExportModalDeck] = useState<Deck | null>(null);
  const [deckToDelete, setDeckToDelete] = useState<{ id: string; title: string; count: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Extract all unique tags
  const allTags = Array.from(new Set(decks.flatMap((d) => d.tags || [])));

  const filteredDecks = decks.filter((deck) => {
    const matchesSearch =
      deck.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (deck.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTag = selectedTag === 'all' || (deck.tags && deck.tags.includes(selectedTag));
    return matchesSearch && matchesTag;
  });

  const confirmDeleteDeck = () => {
    if (!deckToDelete) return;
    deckStore.deleteDeck(deckToDelete.id);
    setDeckToDelete(null);
    onDeckDeleted();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        setImportError(null);
        const text = event.target?.result as string;
        const imported = deckStore.importDeckFromJson(text);
        onDeckImported(imported);
      } catch (err: any) {
        setImportError('Failed to import deck JSON: ' + (err.message || 'Invalid format'));
      }
    };
    reader.readAsText(file);
  };

  const downloadExportFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F1F0ED] border-2 border-[#141414] p-5">
        <div>
          <h2 className="text-sm font-bold text-[#141414] uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#141414]" />
            Your Flashcard Decks ({decks.length})
          </h2>
          <p className="text-[11px] text-zinc-600 mt-0.5">
            Spaced repetition study, quiz recall, or export to Anki/Markdown.
          </p>
        </div>

        {/* Import JSON button */}
        <label className="cursor-pointer px-3 py-1.5 bg-white border border-[#141414] text-[#141414] text-xs font-bold uppercase flex items-center gap-1.5 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors self-start sm:self-auto">
          <Upload className="w-3.5 h-3.5" />
          Import Deck (JSON)
          <input
            type="file"
            accept=".json"
            onChange={handleImportJson}
            className="hidden"
          />
        </label>
      </div>

      {importError && (
        <div className="bg-[#FF4444] text-white p-3 border-2 border-[#141414] text-xs font-mono font-bold flex items-center justify-between">
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="text-white hover:underline text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Search & Tag Filter */}
      {decks.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#141414] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="SEARCH DECKS BY TITLE OR TAG..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-[#141414] text-xs text-[#141414] placeholder-zinc-500 font-bold focus:outline-none"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              <span className="text-[10px] text-[#141414] font-bold uppercase flex items-center gap-1 shrink-0">
                <Tag className="w-3 h-3" /> Filter:
              </span>
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                className={`px-2.5 py-1 border border-[#141414] text-[10px] font-bold uppercase shrink-0 transition-all ${
                  selectedTag === 'all'
                    ? 'bg-[#141414] text-[#E4E3E0]'
                    : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-2.5 py-1 border border-[#141414] text-[10px] font-bold uppercase shrink-0 transition-all ${
                    selectedTag === tag
                      ? 'bg-[#141414] text-[#E4E3E0]'
                      : 'bg-white text-[#141414] hover:bg-[#EBE9E4]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Decks Grid */}
      {filteredDecks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDecks.map((deck) => {
            const recallCount = deck.cards.filter((c) => c.type === 'recall').length;
            const appCount = deck.cards.filter((c) => c.type === 'application').length;
            const misCount = deck.cards.filter((c) => c.type === 'misconception').length;

            return (
              <div
                key={deck.id}
                className="bg-white border-2 border-[#141414] p-4 flex flex-col justify-between group hover:bg-[#F9F8F6] transition-all"
              >
                <div>
                  {/* Deck Title */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-[#141414] text-xs uppercase tracking-tight line-clamp-1">
                      {deck.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setDeckToDelete({ id: deck.id, title: deck.title, count: deck.cards.length })}
                      className="p-1 text-[#141414] hover:bg-[#FF4444] hover:text-white border border-transparent hover:border-[#141414] transition-colors shrink-0"
                      title="Delete deck"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-zinc-600 line-clamp-2 mb-3 leading-relaxed">
                    {deck.description || 'No description.'}
                  </p>

                  {/* Card Type Counts Pill Strip */}
                  <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase mb-4">
                    <span className="px-2 py-0.5 bg-white border border-[#141414] text-[#141414]">
                      {recallCount} Recall
                    </span>
                    <span className="px-2 py-0.5 bg-[#FFD700] border border-[#141414] text-[#141414]">
                      {appCount} App
                    </span>
                    <span className="px-2 py-0.5 bg-[#141414] text-[#E4E3E0]">
                      {misCount} Misc
                    </span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-[#141414] space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectStudy(deck)}
                      className="flex-1 py-1.5 bg-[#141414] hover:bg-zinc-800 text-[#E4E3E0] text-xs font-bold uppercase flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Study ({deck.cards.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectQuiz(deck)}
                      className="flex-1 py-1.5 bg-white border border-[#141414] hover:bg-[#EBE9E4] text-[#141414] text-xs font-bold uppercase flex items-center justify-center gap-1.5 transition-all"
                    >
                      <HelpCircle className="w-3 h-3" />
                      Quiz
                    </button>

                    {onEditDeck && (
                      <button
                        type="button"
                        onClick={() => onEditDeck(deck)}
                        className="py-1.5 px-2 bg-white border border-[#141414] hover:bg-[#FFD700] text-[#141414] text-xs font-bold uppercase flex items-center justify-center gap-1 transition-all"
                        title="Edit questions or delete cards in deck"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>
                    )}
                  </div>

                  {/* Export Options */}
                  <div className="flex items-center justify-between text-[10px] text-zinc-600 pt-1">
                    <span className="truncate max-w-[120px]">{deck.sourceFileName || 'Notes'}</span>
                    <button
                      type="button"
                      onClick={() => setExportModalDeck(deck)}
                      className="text-[#141414] hover:bg-[#FFD700] px-1.5 py-0.5 border border-[#141414] font-bold uppercase flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Export
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#F1F0ED] border-2 border-[#141414] p-8 text-center max-w-md mx-auto my-6 font-mono">
          <div className="w-10 h-10 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#141414] text-xs uppercase">No Flashcard Decks Found</h3>
          <p className="text-[11px] text-zinc-600 mt-1 uppercase">
            {searchTerm
              ? 'No decks match your active filter criteria.'
              : 'Upload study notes above to generate your first deck.'}
          </p>
        </div>
      )}

      {/* Export Modal */}
      {exportModalDeck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/70">
          <div className="bg-[#E4E3E0] border-2 border-[#141414] max-w-md w-full p-5 font-mono space-y-4">
            <div className="flex justify-between items-center pb-3 border-b-2 border-[#141414]">
              <h3 className="font-bold text-[#141414] text-xs uppercase">
                Export Deck: {exportModalDeck.title}
              </h3>
              <button
                type="button"
                onClick={() => setExportModalDeck(null)}
                className="text-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] px-1.5 py-0.5 border border-[#141414] text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-[#141414] uppercase font-bold">
              Select export target format ({exportModalDeck.cards.length} cards):
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const csv = deckStore.exportDeckToAnkiCsv(exportModalDeck);
                  downloadExportFile(csv, `${exportModalDeck.title}_Anki.csv`, 'text/csv');
                  setExportModalDeck(null);
                }}
                className="w-full p-3 bg-white border border-[#141414] hover:bg-[#FFD700] text-left text-xs font-bold text-[#141414] flex items-center gap-3 transition-colors uppercase"
              >
                <div className="p-1.5 bg-[#141414] text-[#E4E3E0]">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <div>Anki Deck CSV (.csv)</div>
                  <div className="text-[9px] font-normal text-zinc-700">
                    Import into Anki desktop or mobile
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const md = deckStore.exportDeckToMarkdown(exportModalDeck);
                  downloadExportFile(md, `${exportModalDeck.title}.md`, 'text/markdown');
                  setExportModalDeck(null);
                }}
                className="w-full p-3 bg-white border border-[#141414] hover:bg-[#FFD700] text-left text-xs font-bold text-[#141414] flex items-center gap-3 transition-colors uppercase"
              >
                <div className="p-1.5 bg-[#141414] text-[#E4E3E0]">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div>Markdown Printable (.md)</div>
                  <div className="text-[9px] font-normal text-zinc-700">
                    Clean study cheat-sheet for Obsidian or Notion
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const json = deckStore.exportDeckToJson(exportModalDeck);
                  downloadExportFile(json, `${exportModalDeck.title}.json`, 'application/json');
                  setExportModalDeck(null);
                }}
                className="w-full p-3 bg-white border border-[#141414] hover:bg-[#FFD700] text-left text-xs font-bold text-[#141414] flex items-center gap-3 transition-colors uppercase"
              >
                <div className="p-1.5 bg-[#141414] text-[#E4E3E0]">
                  <FileCode className="w-4 h-4" />
                </div>
                <div>
                  <div>Backup JSON (.json)</div>
                  <div className="text-[9px] font-normal text-zinc-700">
                    Full backup with source tags & SM-2 review history
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deckToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/70">
          <div className="bg-[#E4E3E0] border-2 border-[#141414] max-w-sm w-full p-5 font-mono space-y-4">
            <div className="flex items-center gap-2 text-[#FF4444] font-bold text-xs uppercase pb-2 border-b-2 border-[#141414]">
              <Trash2 className="w-4 h-4" />
              <span>Delete Deck Confirmation</span>
            </div>

            <p className="text-xs text-[#141414] leading-relaxed">
              Are you sure you want to delete <strong className="uppercase">"{deckToDelete.title}"</strong> ({deckToDelete.count} cards)? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#141414]">
              <button
                type="button"
                onClick={() => setDeckToDelete(null)}
                className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] hover:bg-[#EBE9E4] text-xs font-bold uppercase transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteDeck}
                className="px-3 py-1.5 bg-[#FF4444] text-white border border-[#141414] hover:bg-red-700 text-xs font-bold uppercase flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Deck
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
