import React, { useRef, useState } from 'react';
import { FileUp, FileText, Presentation, FileCode, Image as ImageIcon, Sparkles, BookOpen, AlertCircle } from 'lucide-react';
import { parseFile } from '../parsers';
import { ParsedDocument } from '../types';

interface Props {
  onDocumentParsed: (doc: ParsedDocument) => void;
  isProcessing: boolean;
  onOpenModal?: () => void;
}

export const FileUpload: React.FC<Props> = ({ onDocumentParsed, isProcessing, onOpenModal }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parseProgress, setParseProgress] = useState<{ percent: number; text: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setErrorMessage(null);

    try {
      setParseProgress({ percent: 10, text: `Opening ${file.name}...` });
      const parsedDoc = await parseFile(file, (percent, text) => {
        setParseProgress({ percent, text });
      });

      if (!parsedDoc.text || parsedDoc.text.trim().length === 0) {
        throw new Error('No text content could be extracted from this file. Please check if the file is valid.');
      }

      setParseProgress({ percent: 100, text: 'File extracted successfully!' });
      setTimeout(() => {
        setParseProgress(null);
        onDocumentParsed(parsedDoc);
      }, 300);
    } catch (err: any) {
      console.error('File parse error:', err);
      setErrorMessage(err.message || 'Error parsing file. Please try another file format.');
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

  // Sample study material generator for instant testing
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
            text: `Osmosis is the net movement of water molecules across a selectively permeable membrane from a region of lower solute concentration to a region of higher solute concentration. This is a passive transport process requiring no cellular energy (ATP).\n\nPlant cells rely on osmosis to maintain turgor pressure. When a plant cell is placed in a hypotonic solution, water rushes into the cell vacuole, pushing against the rigid cellulose cell wall. This creates turgor pressure which keeps the plant stem upright and firm. Conversely, in a hypertonic solution, water leaves the cell causing plasmolysis, where the cell membrane pulls away from the cell wall, causing wilting.`,
          },
          {
            pageNum: 2,
            label: 'Section 2: Active vs Passive Transport',
            text: `Passive transport includes simple diffusion, facilitated diffusion using carrier proteins, and osmosis. These processes occur spontaneously down a concentration gradient (high to low). Active transport requires energy in the form of ATP to move molecules against their concentration gradient (low to high), such as the sodium-potassium pump (Na+/K+-ATPase) essential for neural impulse transmission.`,
          },
        ],
      };
    } else if (sampleType === 'ph_history') {
      doc = {
        label: 'Philippine History — Katipunan & Revolution.pptx',
        fileType: 'pptx',
        text: `[Slide 1: Founding of the Katipunan]
The KKK (Kataas-taasang, Kagalang-galangang Katipunan ng mga Anak ng Bayan) was founded on July 7, 1892 in Tondo, Manila by Andres Bonifacio, Ladislao Diwa, Teodoro Plata, and Deodato Arellano following the arrest and exile of Dr. Jose Rizal.
Speaker Notes: Emphasize that Katipunan was a secret revolutionary society aiming for complete independence from Spanish colonial rule through armed revolution, unlike Rizal's Liga Filipina which advocated peaceful reform.

[Slide 2: Kartilya ng Katipunan]
Written by Emilio Jacinto, the "Brains of the Katipunan", the Kartilya served as the guidebook for new members, containing 14 moral and civic principles emphasizing honor, equality, patriotism, and respect for women.
Speaker Notes: Highlight Kartilya #1: "Ang kabuhayang hindi ginugugol sa isang dakila at banal na kadahilanan ay kahoy na walang lilim, kundi man damong makamandag." (A life not dedicated to a noble cause is like a tree without shade or a poisonous weed.)

[Slide 3: Cry of Pugad Lawin]
In August 1896, following the discovery of the Katipunan by Spanish authorities, Katipuneros gathered in Pugad Lawin and tore their cedulas (community tax certificates) shouting "Mabuhay ang Filipinas!", marking the start of the Philippine Revolution.`,
        sections: [
          {
            pageNum: 1,
            label: 'Slide 1',
            text: 'Founding of the Katipunan on July 7, 1892 in Tondo, Manila by Andres Bonifacio, Ladislao Diwa, Teodoro Plata, and Deodato Arellano following Rizal exile.',
            notes: 'Katipunan aimed for complete independence from Spanish colonial rule through armed revolution, unlike Liga Filipina.',
          },
          {
            pageNum: 2,
            label: 'Slide 2',
            text: 'Kartilya ng Katipunan written by Emilio Jacinto (Brains of Katipunan) contained 14 moral and civic principles emphasizing honor, equality, patriotism, and respect for women.',
            notes: 'Kartilya #1: A life not dedicated to a noble cause is like a tree without shade.',
          },
          {
            pageNum: 3,
            label: 'Slide 3',
            text: 'Cry of Pugad Lawin in August 1896. Katipuneros tore their cedulas shouting Mabuhay ang Filipinas!, marking the start of the Philippine Revolution.',
          },
        ],
      };
    } else {
      doc = {
        label: 'Senior High Computer Science — Data Structures.pdf',
        fileType: 'pdf',
        text: `--- Page 1 ---
Linear Data Structures: Arrays and Linked Lists
An array is a linear collection of elements stored at contiguous memory locations. Arrays allow O(1) constant-time random access by index, but inserting or deleting elements in the middle requires O(n) shifting of elements.

A Linked List consists of nodes where each node contains data and a pointer/reference to the next node. Linked Lists allow O(1) time insertion and deletion at known positions without memory shifting, but require O(n) sequential search access.

--- Page 2 ---
Stacks and Queues (LIFO vs FIFO)
A Stack operates on a Last-In, First-Out (LIFO) principle. Key operations are Push (add to top), Pop (remove from top), and Peek (examine top element). Common applications include function call call-stack management and undo mechanisms in text editors.

A Queue operates on a First-In, First-Out (FIFO) principle. Elements are Enqueued at the rear and Dequeued from the front. Common applications include CPU task scheduling and print job spooling.`,
        sections: [
          {
            pageNum: 1,
            label: 'Page 1',
            text: 'Linear Data Structures: Arrays and Linked Lists. Arrays allow O(1) random access, but middle insertion requires O(n) shifting. Linked Lists allow O(1) insertion/deletion at known positions, but O(n) search access.',
          },
          {
            pageNum: 2,
            label: 'Page 2',
            text: 'Stacks and Queues (LIFO vs FIFO). Stack operates on Last-In First-Out (LIFO) with Push/Pop/Peek (undo buffer, call stack). Queue operates on First-In First-Out (FIFO) with Enqueue/Dequeue (CPU scheduling, print spooling).',
          },
        ],
      };
    }

    onDocumentParsed(doc);
  };

  return (
    <div className="bg-[#F1F0ED] border-2 border-[#141414] p-5 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-[#141414] gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#141414] uppercase tracking-wider font-mono flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#141414]" />
            Upload Study Material / Notes
          </h2>
          <p className="text-[11px] text-zinc-600 font-mono mt-0.5">
            Accepts PDF, DOCX, PPTX, TXT, Markdown, and Scanned Image OCR.
          </p>
        </div>

        {onOpenModal && (
          <button
            type="button"
            onClick={onOpenModal}
            className="px-3 py-1.5 bg-[#141414] text-[#E4E3E0] font-mono text-[10px] font-bold uppercase hover:bg-zinc-800 transition-colors self-start sm:self-auto border border-[#141414]"
          >
            ⚙ Advanced Generation Modal Flow
          </button>
        )}
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        className={`border-2 border-dashed border-[#141414] p-6 text-center cursor-pointer transition-all ${
          isDragging
            ? 'bg-[#FFD700]/30 border-solid'
            : 'bg-white hover:bg-[#F9F8F6]'
        } ${isProcessing ? 'pointer-events-none opacity-60' : ''}`}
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

        <h3 className="text-xs font-bold font-mono text-[#141414] uppercase tracking-wide">
          Click or Drag & Drop Study Files Here
        </h3>
        <p className="text-[10px] text-zinc-600 font-mono mt-1 uppercase">
          Supported: PDF, DOCX, PPTX, TXT, MD, Images (OCR)
        </p>

        <div className="flex items-center justify-center gap-4 mt-3 font-mono text-[10px] text-[#141414] font-bold uppercase">
          <span className="flex items-center gap-1"><FileText className="w-3 h-3 text-blue-600" /> DOCX</span>
          <span className="flex items-center gap-1"><Presentation className="w-3 h-3 text-amber-600" /> PPTX</span>
          <span className="flex items-center gap-1"><FileCode className="w-3 h-3 text-red-600" /> PDF</span>
          <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3 text-emerald-600" /> OCR</span>
        </div>
      </div>

      {/* Parse Progress Bar */}
      {parseProgress && (
        <div className="mt-4 p-3 bg-white border border-[#141414] font-mono space-y-2">
          <div className="flex justify-between text-[11px] text-[#141414] font-bold uppercase">
            <span>{parseProgress.text}</span>
            <span>{parseProgress.percent}%</span>
          </div>
          <div className="w-full bg-[#D1D0CB] h-2 border border-[#141414] overflow-hidden">
            <div
              className="bg-[#141414] h-full transition-all duration-200"
              style={{ width: `${parseProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Notice */}
      {errorMessage && (
        <div className="mt-4 p-3 bg-[#FF4444]/20 border border-[#141414] font-mono text-xs text-[#141414] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Instant Demo Samples */}
      <div className="mt-4 pt-3 border-t border-[#141414] font-mono">
        <p className="text-[11px] font-bold text-[#141414] mb-2 uppercase flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#141414]" />
          Or load instant sample study material:
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => loadSampleDoc('biology')}
            className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] font-mono text-[10px] font-bold uppercase hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center gap-1.5"
          >
            <span className="w-2 h-2 rounded-full bg-[#FFD700]"></span>
            Cellular Biology (.docx)
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => loadSampleDoc('ph_history')}
            className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] font-mono text-[10px] font-bold uppercase hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center gap-1.5"
          >
            <span className="w-2 h-2 rounded-full bg-[#99FF99]"></span>
            Philippine History (.pptx)
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => loadSampleDoc('ph_tech')}
            className="px-3 py-1.5 bg-white border border-[#141414] text-[#141414] font-mono text-[10px] font-bold uppercase hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex items-center gap-1.5"
          >
            <span className="w-2 h-2 rounded-full bg-[#FF4444]"></span>
            CS Data Structures (.pdf)
          </button>
        </div>
      </div>
    </div>
  );
};
