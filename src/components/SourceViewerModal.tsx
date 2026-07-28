import React from 'react';
import { X, FileText, Bookmark } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  sourceLabel: string;
  sourceText?: string;
  questionText?: string;
}

export const SourceViewerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  sourceLabel,
  sourceText,
  questionText,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/70">
      <div className="bg-[#E4E3E0] border-2 border-[#141414] max-w-xl w-full font-mono flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-[#141414] flex items-center justify-between bg-[#141414] text-[#E4E3E0]">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-[#E4E3E0] text-[#141414]">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wide">Source Context</h3>
              <p className="text-[10px] text-zinc-300 font-bold uppercase flex items-center gap-1">
                <Bookmark className="w-3 h-3 text-[#FFD700]" />
                {sourceLabel || 'Original Study Note'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#E4E3E0] hover:bg-[#E4E3E0] hover:text-[#141414] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {questionText && (
            <div className="bg-[#FFD700]/20 border border-[#141414] p-3 text-xs text-[#141414]">
              <span className="font-bold uppercase text-[10px] block mb-1">Generated Question:</span>
              <p className="italic">"{questionText}"</p>
            </div>
          )}

          <div>
            <span className="text-[10px] font-bold text-[#141414] uppercase tracking-wider block mb-1">
              Original Material Excerpt:
            </span>
            <div className="bg-white border border-[#141414] p-3 text-xs font-mono text-[#141414] leading-relaxed whitespace-pre-wrap">
              {sourceText || 'Original material chunk text not available for this card.'}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t-2 border-[#141414] bg-[#F1F0ED] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase hover:bg-zinc-800 transition-all"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
