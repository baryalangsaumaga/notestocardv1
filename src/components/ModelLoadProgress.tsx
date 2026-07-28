import React from 'react';
import { LLMEngineMode, ModelInitProgress } from '../types';
import { Cpu, Server, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  progressInfo: ModelInitProgress;
  engineMode: LLMEngineMode;
  onModeChange: (mode: LLMEngineMode) => void;
  onRetryWebLLM: () => void;
  isWebGPUSupported: boolean;
}

export const ModelLoadProgress: React.FC<Props> = ({
  progressInfo,
  engineMode,
  onModeChange,
  onRetryWebLLM,
  isWebGPUSupported,
}) => {
  return (
    <div className="bg-[#F1F0ED] border-2 border-[#141414] p-4 mb-6 font-mono">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#141414]">
        <div className="flex items-center gap-3">
          <div className="bg-[#141414] text-[#E4E3E0] p-2 border border-[#141414]">
            {engineMode === 'web-llm' ? <Cpu className="w-4 h-4" /> : <Server className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-[#141414] text-xs uppercase tracking-tight">
                AI Generation Engine
              </h3>
              <span className={`text-[10px] px-2 py-0.5 border border-[#141414] font-bold uppercase ${
                engineMode === 'web-llm'
                  ? 'bg-[#141414] text-[#E4E3E0]'
                  : 'bg-[#FFD700] text-[#141414]'
              }`}>
                {engineMode === 'web-llm'
                  ? 'Local WebLLM (Llama-3.2-3B)'
                  : 'Gemini 3.6 Flash Server'}
              </span>
            </div>
            <p className="text-[10px] text-zinc-600 mt-0.5 uppercase">
              {engineMode === 'web-llm'
                ? 'Offline WebGPU browser model'
                : 'Fast server pipeline with Gemini AI'}
            </p>
          </div>
        </div>

        {/* Engine Switcher */}
        <div className="flex flex-wrap items-center bg-white border border-[#141414] p-0.5 self-start sm:self-auto gap-0.5">
          <button
            type="button"
            onClick={() => onModeChange('gemini-server')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase transition-colors ${
              engineMode === 'gemini-server'
                ? 'bg-[#141414] text-[#E4E3E0]'
                : 'text-[#141414] hover:bg-[#F1F0ED]'
            }`}
          >
            <Server className="w-3 h-3" />
            Gemini Flash
          </button>
          <button
            type="button"
            onClick={() => onModeChange('web-llm')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase transition-colors ${
              engineMode === 'web-llm'
                ? 'bg-[#141414] text-[#E4E3E0]'
                : 'text-[#141414] hover:bg-[#F1F0ED]'
            }`}
          >
            <Cpu className="w-3 h-3" />
            WebLLM (Local)
          </button>
        </div>
      </div>

      {/* Progress Status for WebLLM */}
      {engineMode === 'web-llm' && (
        <div className="mt-3">
          {progressInfo.status === 'downloading' && (
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] text-[#141414] font-bold uppercase">
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#141414]" />
                  {progressInfo.text || 'Downloading model parameters...'}
                </span>
                <span>{progressInfo.progress}%</span>
              </div>
              <div className="w-full bg-[#D1D0CB] h-2 border border-[#141414] overflow-hidden">
                <div
                  className="bg-[#141414] h-full transition-all duration-300"
                  style={{ width: `${Math.max(progressInfo.progress, 3)}%` }}
                />
              </div>
              <p className="text-[10px] text-zinc-600 uppercase">
                First run caches ~1.5GB model weights locally in browser WebGPU cache.
              </p>
            </div>
          )}

          {progressInfo.status === 'ready' && (
            <div className="flex items-center gap-2 text-[11px] text-[#141414] bg-[#99FF99] border border-[#141414] px-3 py-1.5 font-bold uppercase">
              <CheckCircle2 className="w-4 h-4 text-[#141414] shrink-0" />
              <span>Llama-3.2-3B loaded & active in WebGPU environment</span>
            </div>
          )}

          {progressInfo.status === 'error' && (
            <div className="flex flex-col gap-2 bg-[#FFD700]/30 border border-[#141414] text-[#141414] p-3 text-[11px]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#141414] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold uppercase">WebGPU Notice:</span>{' '}
                  {progressInfo.text}
                </div>
              </div>
              {!isWebGPUSupported && (
                <p className="text-[10px] text-zinc-700 uppercase pl-6">
                  WebGPU is disabled in browser preview frame. Automatically using <strong>Server AI Mode (Gemini 3.6 Flash)</strong> for card generation.
                </p>
              )}
              {isWebGPUSupported && (
                <div className="flex gap-2 pl-6 mt-1">
                  <button
                    type="button"
                    onClick={onRetryWebLLM}
                    className="px-2.5 py-1 bg-[#141414] text-[#E4E3E0] text-[10px] uppercase font-bold"
                  >
                    Retry WebLLM
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('gemini-server')}
                    className="px-2.5 py-1 bg-white border border-[#141414] text-[#141414] text-[10px] uppercase font-bold hover:bg-[#F1F0ED]"
                  >
                    Switch to Server AI
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {engineMode === 'gemini-server' && (
        <div className="mt-3 flex items-center gap-2 text-[11px] text-[#141414] bg-white border border-[#141414] px-3 py-1.5 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Server AI mode active • Instant card generation with Gemini 3.6 Flash</span>
        </div>
      )}
    </div>
  );
};
