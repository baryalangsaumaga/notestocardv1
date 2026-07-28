import React, { useRef, useState } from 'react';
import {
  FileUp,
  FileText,
  Presentation,
  FileCode,
  Image as ImageIcon,
  Sparkles,
  BookOpen,
  AlertCircle,
  X,
  CheckSquare,
  Square,
  Sliders,
  Play,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  Brain,
  HelpCircle,
} from 'lucide-react';
import { parseFile } from '../parsers';
import {
  ParsedDocument,
  GenerationConfig,
  FlashcardType,
  QuizType,
} from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (doc: ParsedDocument, config: GenerationConfig) => Promise<void>;
  isProcessing: boolean;
  onNavigateAfterGenerate?: (targetView: 'review' | 'study' | 'quiz') => void;
}

export const UploadModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onGenerate,
  isProcessing,
  onNavigateAfterGenerate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step state: 1 = File/Notes, 2 = Custom Options, 3 = Generating/Done
  const [modalStep, setModalStep] = useState<1 | 2 | 3>(1);

  // File parsing states
  const [selectedDoc, setSelectedDoc] = useState<ParsedDocument | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parseProgress, setParseProgress] = useState<{ percent: number; text: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Custom Generation Configuration
  const [flashcardTypes, setFlashcardTypes] = useState<FlashcardType[]>([
    'recall',
    'application',
    'misconception',
  ]);
  const [flashcardCount, setFlashcardCount] = useState<number>(10);

  const [quizTypes, setQuizTypes] = useState<QuizType[]>([
    'multiple-choice',
    'fill-in-blank',
    'matching',
    'enumeration',
    'true-false',
  ]);
  const [quizCount, setQuizCount] = useState<number>(10);

  const [generationDone, setGenerationDone] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setErrorMessage(null);

    try {
      setParseProgress({ percent: 15, text: `Opening ${file.name}...` });
      const parsedDoc = await parseFile(file, (percent, text) => {
        setParseProgress({ percent, text });
      });

      if (!parsedDoc.text || parsedDoc.text.trim().length === 0) {
        throw new Error('No text content extracted from this file. Please try another document.');
      }

      setParseProgress({ percent: 100, text: 'Text extracted!' });
      setSelectedDoc(parsedDoc);
      setTimeout(() => {
        setParseProgress(null);
        setModalStep(2); // Advance to configuration step
      }, 250);
    } catch (err: any) {
      console.error('File parse error:', err);
      setErrorMessage(err.message || 'Error parsing file.');
      setParseProgress(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
    }
  };

  const loadSampleDoc = (sampleType: 'biology' | 'ph_history' | 'ph_tech') => {
    setErrorMessage(null);

    let doc: ParsedDocument;
    if (sampleType === 'biology') {
      doc = {
        label: 'Cellular Biology — Chapter 3.docx',
        fileType: 'docx',
        text: `Osmosis and Cell Transport Mechanics
Osmosis is the net movement of water molecules across a selectively permeable membrane from a region of lower solute concentration to a region of higher solute concentration. This is a passive transport process requiring no cellular energy (ATP).

Plant cells rely on osmosis to maintain turgor pressure. When a plant cell is placed in a hypotonic solution, water rushes into the cell vacuole, pushing against the rigid cellulose cell wall. This creates turgor pressure which keeps the plant stem upright and firm. Conversely, in a hypertonic solution, water leaves the cell causing plasmolysis, where the cell membrane pulls away from the cell wall, causing wilting.

Active Transport vs Passive Transport
Passive transport includes simple diffusion, facilitated diffusion using carrier proteins, and osmosis. These processes occur spontaneously down a concentration gradient (high to low). Active transport requires energy in the form of ATP to move molecules against their concentration gradient (low to high), such as the sodium-potassium pump (Na+/K+-ATPase) essential for neural impulse transmission.`,
        sections: [
          {
            pageNum: 1,
            label: 'Section 1: Osmosis & Turgor Pressure',
            text: `Osmosis is the net movement of water molecules across a selectively permeable membrane...`,
          },
          {
            pageNum: 2,
            label: 'Section 2: Active vs Passive Transport',
            text: `Passive transport includes simple diffusion, facilitated diffusion using carrier proteins, and osmosis...`,
          },
        ],
      };
    } else if (sampleType === 'ph_history') {
      doc = {
        label: 'Philippine History — Katipunan & Revolution.pptx',
        fileType: 'pptx',
        text: `[Slide 1: Founding of the Katipunan]
The KKK (Kataas-taasang, Kagalang-galangang Katipunan ng mga Anak ng Bayan) was founded on July 7, 1892 in Tondo, Manila by Andres Bonifacio, Ladislao Diwa, Teodoro Plata, and Deodato Arellano following the arrest and exile of Dr. Jose Rizal.

[Slide 2: Kartilya ng Katipunan]
Written by Emilio Jacinto, the "Brains of the Katipunan", the Kartilya served as the guidebook for new members, containing 14 moral and civic principles emphasizing honor, equality, patriotism, and respect for women.

[Slide 3: Cry of Pugad Lawin]
In August 1896, following the discovery of the Katipunan by Spanish authorities, Katipuneros gathered in Pugad Lawin and tore their cedulas (community tax certificates) shouting "Mabuhay ang Filipinas!", marking the start of the Philippine Revolution.`,
      };
    } else {
      doc = {
        label: 'Senior High Computer Science — Data Structures.pdf',
        fileType: 'pdf',
        text: `Linear Data Structures: Arrays and Linked Lists
An array is a linear collection of elements stored at contiguous memory locations. Arrays allow O(1) constant-time random access by index, but inserting or deleting elements in the middle requires O(n) shifting.

A Linked List consists of nodes where each node contains data and a pointer to the next node. Linked Lists allow O(1) time insertion and deletion at known positions.

Stacks and Queues (LIFO vs FIFO)
A Stack operates on a Last-In, First-Out (LIFO) principle. Key operations are Push, Pop, and Peek.
A Queue operates on a First-In, First-Out (FIFO) principle with Enqueue and Dequeue.`,
      };
    }

    setSelectedDoc(doc);
    setModalStep(2);
  };

  const toggleFlashcardType = (t: FlashcardType) => {
    if (flashcardTypes.includes(t)) {
      if (flashcardTypes.length === 1) return; // keep at least 1
      setFlashcardTypes(flashcardTypes.filter((x) => x !== t));
    } else {
      setFlashcardTypes([...flashcardTypes, t]);
    }
  };

  const toggleQuizType = (q: QuizType) => {
    if (quizTypes.includes(q)) {
      if (quizTypes.length === 1) return; // keep at least 1
      setQuizTypes(quizTypes.filter((x) => x !== q));
    } else {
      setQuizTypes([...quizTypes, q]);
    }
  };

  const handleStartGeneration = async () => {
    if (!selectedDoc) return;

    setModalStep(3);
    const config: GenerationConfig = {
      flashcardTypes,
      flashcardCount,
      quizTypes,
      quizCount,
    };

    try {
      await onGenerate(selectedDoc, config);
      setGenerationDone(true);
    } catch (err) {
      console.error('Modal generation error:', err);
    }
  };

  const resetModal = () => {
    setSelectedDoc(null);
    setModalStep(1);
    setGenerationDone(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#141414]/70 backdrop-blur-xs font-mono">
      <div className="bg-[#F1F0ED] border-2 border-[#141414] w-full max-w-2xl max-h-[92vh] overflow-y-auto flex flex-col shadow-[8px_8px_0px_#141414]">
        {/* Modal Top Banner */}
        <div className="flex items-center justify-between p-4 bg-[#141414] text-[#E4E3E0] sticky top-0 z-10 border-b-2 border-[#141414]">
          <div className="flex items-center gap-2">
            <span className="bg-[#FFD700] text-[#141414] text-[10px] font-bold px-2 py-0.5 uppercase">
              STEP {modalStep} OF 3
            </span>
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider">
              {modalStep === 1 && 'Upload Study Material / Notes'}
              {modalStep === 2 && 'Custom Flashcard & Quiz Configuration'}
              {modalStep === 3 && (generationDone ? 'Generation Complete — Choose Next Step' : 'Generating Custom Study Set')}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 border border-[#E4E3E0] hover:bg-[#E4E3E0] hover:text-[#141414] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Main Content Body */}
        <div className="p-5 flex-1 space-y-5">
          {/* STEP 1: Upload / Select File or Notes */}
          {modalStep === 1 && (
            <div className="space-y-4">
              <div className="text-xs text-zinc-700">
                Upload your lecture notes, slides, or textbook excerpts to generate tailored flashcards and practice quizzes.
              </div>

              {/* File Drop Box */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed border-[#141414] p-6 text-center cursor-pointer transition-all ${
                  isDragging ? 'bg-[#FFD700]/30 border-solid' : 'bg-white hover:bg-[#F9F8F6]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => handleFileChange(e.target.files)}
                  className="hidden"
                />

                <div className="mx-auto w-10 h-10 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mb-2">
                  <FileUp className="w-5 h-5" />
                </div>

                <h3 className="text-xs font-bold text-[#141414] uppercase">
                  Click or Drag & Drop Study File Here
                </h3>
                <p className="text-[10px] text-zinc-600 mt-1 uppercase">
                  PDF, DOCX, PPTX, TXT, Markdown, or Image OCR
                </p>

                <div className="flex items-center justify-center gap-3 mt-3 text-[10px] text-[#141414] font-bold uppercase">
                  <span className="flex items-center gap-1"><FileText className="w-3 h-3 text-blue-600" /> DOCX</span>
                  <span className="flex items-center gap-1"><Presentation className="w-3 h-3 text-amber-600" /> PPTX</span>
                  <span className="flex items-center gap-1"><FileCode className="w-3 h-3 text-red-600" /> PDF</span>
                  <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3 text-emerald-600" /> OCR</span>
                </div>
              </div>

              {/* Progress Bar */}
              {parseProgress && (
                <div className="p-3 bg-white border border-[#141414] space-y-1.5 text-xs">
                  <div className="flex justify-between font-bold uppercase">
                    <span>{parseProgress.text}</span>
                    <span>{parseProgress.percent}%</span>
                  </div>
                  <div className="w-full bg-[#D1D0CB] h-2 border border-[#141414] overflow-hidden">
                    <div
                      className="bg-[#141414] h-full transition-all"
                      style={{ width: `${parseProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-[#FF4444]/20 border border-[#141414] text-xs text-[#141414] flex items-center gap-2 font-bold">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Instant Demo Material Buttons */}
              <div className="pt-3 border-t border-[#141414]">
                <p className="text-[10px] font-bold uppercase text-[#141414] mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Or load sample study notes:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => loadSampleDoc('biology')}
                    className="p-2.5 bg-white border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
                  >
                    <span className="text-[10px] font-bold uppercase block text-[#FFD700]">Biology</span>
                    <span className="text-[10px] font-semibold block truncate">Cellular Biology (.docx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadSampleDoc('ph_history')}
                    className="p-2.5 bg-white border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
                  >
                    <span className="text-[10px] font-bold uppercase block text-[#99FF99]">History</span>
                    <span className="text-[10px] font-semibold block truncate">Katipunan (.pptx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadSampleDoc('ph_tech')}
                    className="p-2.5 bg-white border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
                  >
                    <span className="text-[10px] font-bold uppercase block text-[#FF4444]">CS Data</span>
                    <span className="text-[10px] font-semibold block truncate">Data Structures (.pdf)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Configuration & Selection for Flashcard and Quiz Types */}
          {modalStep === 2 && selectedDoc && (
            <div className="space-y-5">
              {/* Material Overview Badge */}
              <div className="p-3 bg-white border border-[#141414] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[9px] font-bold uppercase text-zinc-500 block">Selected Material</span>
                  <span className="font-bold text-[#141414]">{selectedDoc.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setModalStep(1)}
                  className="text-[10px] font-bold uppercase underline text-[#141414]"
                >
                  Change File
                </button>
              </div>

              {/* Flashcard Customization Section */}
              <div className="bg-white border-2 border-[#141414] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#141414] pb-2">
                  <h4 className="text-xs font-bold uppercase text-[#141414] flex items-center gap-1.5">
                    <Brain className="w-4 h-4 text-[#141414]" />
                    1. Flashcards Configuration
                  </h4>
                  <span className="text-[10px] bg-[#99FF99] px-2 py-0.5 border border-[#141414] font-bold uppercase">
                    Select Types
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-[#141414] block">
                    Choose Flashcard Types to Generate:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleFlashcardType('recall')}
                      className={`p-2.5 border border-[#141414] text-left font-bold uppercase transition-all ${
                        flashcardTypes.includes('recall')
                          ? 'bg-[#141414] text-[#E4E3E0]'
                          : 'bg-[#F1F0ED] text-[#141414] opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px]">
                        {flashcardTypes.includes('recall') ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#FFD700]" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                        Recall
                      </div>
                      <p className="text-[9px] font-normal normal-case opacity-80 mt-1">
                        Direct facts & definitions.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFlashcardType('application')}
                      className={`p-2.5 border border-[#141414] text-left font-bold uppercase transition-all ${
                        flashcardTypes.includes('application')
                          ? 'bg-[#141414] text-[#E4E3E0]'
                          : 'bg-[#F1F0ED] text-[#141414] opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px]">
                        {flashcardTypes.includes('application') ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#FFD700]" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                        Application
                      </div>
                      <p className="text-[9px] font-normal normal-case opacity-80 mt-1">
                        Problem solving & scenarios.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFlashcardType('misconception')}
                      className={`p-2.5 border border-[#141414] text-left font-bold uppercase transition-all ${
                        flashcardTypes.includes('misconception')
                          ? 'bg-[#141414] text-[#E4E3E0]'
                          : 'bg-[#F1F0ED] text-[#141414] opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px]">
                        {flashcardTypes.includes('misconception') ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#FFD700]" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                        Misc / Traps
                      </div>
                      <p className="text-[9px] font-normal normal-case opacity-80 mt-1">
                        Common errors & nuances.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#141414] flex items-center justify-between text-xs">
                  <label className="font-bold uppercase text-[10px] text-[#141414]">
                    Target Flashcard Count: {flashcardCount} cards
                  </label>
                  <input
                    type="range"
                    min={4}
                    max={30}
                    step={2}
                    value={flashcardCount}
                    onChange={(e) => setFlashcardCount(Number(e.target.value))}
                    className="w-40 accent-[#141414] cursor-pointer"
                  />
                </div>
              </div>

              {/* Quiz Customization Section */}
              <div className="bg-white border-2 border-[#141414] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#141414] pb-2">
                  <h4 className="text-xs font-bold uppercase text-[#141414] flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#141414]" />
                    2. Quiz Question Types & Item Count
                  </h4>
                  <span className="text-[10px] bg-[#FFD700] px-2 py-0.5 border border-[#141414] font-bold uppercase">
                    Question Selection
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-[#141414] block">
                    Select Quiz Formats to Include:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {[
                      { id: 'multiple-choice', label: 'Multiple Choice', desc: '4 options with distractors' },
                      { id: 'fill-in-blank', label: 'Fill-in-the-Blank', desc: 'Exact recall completion' },
                      { id: 'matching', label: 'Matching Type', desc: 'Pair terms & definitions' },
                      { id: 'enumeration', label: 'Enumeration', desc: 'List key sub-items' },
                      { id: 'true-false', label: 'True or False', desc: 'Statement validity' },
                    ].map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => toggleQuizType(q.id as QuizType)}
                        className={`p-2 border border-[#141414] text-left font-bold uppercase transition-all ${
                          quizTypes.includes(q.id as QuizType)
                            ? 'bg-[#141414] text-[#E4E3E0]'
                            : 'bg-[#F1F0ED] text-[#141414] opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-[10px]">
                          {quizTypes.includes(q.id as QuizType) ? (
                            <CheckSquare className="w-3.5 h-3.5 text-[#FFD700]" />
                          ) : (
                            <Square className="w-3.5 h-3.5" />
                          )}
                          {q.label}
                        </div>
                        <span className="text-[8px] font-normal normal-case block opacity-80 mt-0.5">
                          {q.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#141414] flex items-center justify-between text-xs">
                  <label className="font-bold uppercase text-[10px] text-[#141414]">
                    Quiz Item Count: {quizCount} Items
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={25}
                    step={1}
                    value={quizCount}
                    onChange={(e) => setQuizCount(Number(e.target.value))}
                    className="w-40 accent-[#141414] cursor-pointer"
                  />
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => setModalStep(1)}
                  className="px-4 py-2 bg-white border border-[#141414] text-xs font-bold uppercase hover:bg-[#EBE9E4]"
                >
                  ← Back
                </button>

                <button
                  type="button"
                  onClick={handleStartGeneration}
                  className="px-6 py-2 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase hover:bg-zinc-800 flex items-center gap-2 border border-[#141414]"
                >
                  <Play className="w-3.5 h-3.5 text-[#FFD700]" />
                  Generate Flashcards & Quiz →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Generation Status & Next Steps */}
          {modalStep === 3 && (
            <div className="space-y-6 text-center py-4">
              {!generationDone ? (
                <div className="space-y-4">
                  <div className="w-12 h-12 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mx-auto animate-bounce">
                    <Sparkles className="w-6 h-6 text-[#FFD700]" />
                  </div>
                  <h3 className="text-sm font-bold uppercase text-[#141414]">
                    Generating Custom Study Deck & Quiz...
                  </h3>
                  <p className="text-[11px] text-zinc-600 uppercase">
                    Building {flashcardCount} flashcards ({flashcardTypes.join(', ')}) & {quizCount} quiz questions ({quizTypes.join(', ')})...
                  </p>
                  <div className="w-full bg-[#D1D0CB] h-3 border border-[#141414] max-w-sm mx-auto overflow-hidden">
                    <div className="bg-[#141414] h-full w-full animate-pulse" />
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="w-12 h-12 bg-[#99FF99] border-2 border-[#141414] flex items-center justify-center mx-auto text-[#141414]">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold uppercase text-[#141414]">
                      Generation Complete!
                    </h3>
                    <p className="text-xs text-zinc-600 uppercase mt-1">
                      Ready to review or launch active study mode.
                    </p>
                  </div>

                  <div className="bg-white border-2 border-[#141414] p-4 text-left font-mono space-y-3">
                    <span className="text-[10px] font-bold uppercase text-[#141414] bg-[#FFD700] px-2 py-0.5 border border-[#141414]">
                      What is your next step?
                    </span>

                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onNavigateAfterGenerate) onNavigateAfterGenerate('review');
                        }}
                        className="p-3 bg-[#F1F0ED] border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold uppercase block">
                            Option 1: Review & Customize Cards
                          </span>
                          <span className="text-[10px] font-normal opacity-80 block">
                            Edit questions, filter difficulties, and verify content in DeckReview.
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onNavigateAfterGenerate) onNavigateAfterGenerate('study');
                        }}
                        className="p-3 bg-[#F1F0ED] border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold uppercase block">
                            Option 2: Start Studying Immediately
                          </span>
                          <span className="text-[10px] font-normal opacity-80 block">
                            Launch 3D interactive flashcards with SM-2 Spaced Repetition.
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onNavigateAfterGenerate) onNavigateAfterGenerate('quiz');
                        }}
                        className="p-3 bg-[#F1F0ED] border border-[#141414] text-left hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold uppercase block">
                            Option 3: Take Practice Quiz Now
                          </span>
                          <span className="text-[10px] font-normal opacity-80 block">
                            Test knowledge with multiple choice, matching, fill-in, & enumeration.
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
