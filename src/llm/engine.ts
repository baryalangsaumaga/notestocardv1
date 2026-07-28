import { CreateMLCEngine, MLCEngineInterface } from '@mlc-ai/web-llm';
import { LLMEngineMode, ModelInitProgress, RawFlashcard, GenerationConfig } from '../types';
import { buildFlashcardMessages } from './flashcardPrompt';
import { REPAIR_MESSAGE, validateCards } from '../processing/cardValidator';

export const DEFAULT_MODEL_ID = 'Llama-3.2-3B-Instruct-q4f16_1-MLC';

let engineInstance: MLCEngineInterface | null = null;
let currentMode: LLMEngineMode = 'web-llm';

/**
 * Checks if WebGPU is available in current browser environment.
 */
export function isWebGPUSupported(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

/**
 * Initializes the WebLLM engine or verifies Gemini server mode.
 */
export async function initializeEngine(
  mode: LLMEngineMode = 'web-llm',
  onProgress?: (progressInfo: ModelInitProgress) => void
): Promise<boolean> {
  currentMode = mode;

  if (mode === 'gemini-server') {
    currentMode = 'gemini-server';
    if (onProgress) {
      onProgress({
        progress: 100,
        text: 'Server AI Mode Active (Gemini 3.6 Flash)',
        status: 'gemini-ready',
      });
    }
    return true;
  }

  // WebLLM mode
  if (!isWebGPUSupported()) {
    currentMode = 'gemini-server';
    if (onProgress) {
      onProgress({
        progress: 100,
        text: 'WebGPU not available in sandbox. Active mode: Server AI (Gemini 3.6 Flash).',
        status: 'gemini-ready',
      });
    }
    return true;
  }

  if (engineInstance) {
    if (onProgress) {
      onProgress({
        progress: 100,
        text: `Model ${DEFAULT_MODEL_ID} Ready (Local WebLLM)`,
        status: 'ready',
      });
    }
    return true;
  }

  try {
    if (onProgress) {
      onProgress({
        progress: 0,
        text: `Starting download of ${DEFAULT_MODEL_ID}...`,
        status: 'downloading',
      });
    }

    engineInstance = await CreateMLCEngine(DEFAULT_MODEL_ID, {
      initProgressCallback: (report) => {
        const pct = Math.round((report.progress || 0) * 100);
        if (onProgress) {
          onProgress({
            progress: pct,
            text: report.text || `Loading model weights (${pct}%)...`,
            status: 'downloading',
          });
        }
      },
    });

    if (onProgress) {
      onProgress({
        progress: 100,
        text: `Llama-3.2-3B Model loaded successfully in WebGPU!`,
        status: 'ready',
      });
    }
    return true;
  } catch (error: any) {
    console.warn('WebLLM Init failed, falling back to Gemini Server AI:', error);
    currentMode = 'gemini-server';
    if (onProgress) {
      onProgress({
        progress: 100,
        text: `Switched to Server AI (Gemini 3.6 Flash).`,
        status: 'gemini-ready',
      });
    }
    return true;
  }
}

/**
 * Generates flashcards for a text chunk using either WebLLM or Gemini Server API.
 * Includes card validation and 1-turn retry logic as required by spec.
 */
export async function generateCardsForChunk(
  chunkText: string,
  sourceLabel: string,
  mode: LLMEngineMode = currentMode,
  config?: GenerationConfig
): Promise<RawFlashcard[]> {
  const messages = buildFlashcardMessages(chunkText, sourceLabel, config);

  if (mode === 'gemini-server' || !engineInstance) {
    // Call server endpoint
    return generateCardsViaServerApi(chunkText, sourceLabel, config, mode);
  }

  // WebLLM execution
  try {
    const response = await engineInstance.chat.completions.create({
      messages: messages as any,
      temperature: 0.3,
      max_tokens: 1024,
    });

    const rawOutput = response.choices[0]?.message?.content || '';
    let cards = validateCards(rawOutput);

    // If initial output invalid, retry once with repair prompt
    if (!cards) {
      console.warn('WebLLM output invalid JSON. Retrying once with repair prompt...');
      const repairMessages = [
        ...messages,
        { role: 'assistant', content: rawOutput },
        { role: 'user', content: REPAIR_MESSAGE },
      ];

      const retryResponse = await engineInstance.chat.completions.create({
        messages: repairMessages as any,
        temperature: 0.1,
        max_tokens: 1024,
      });

      const retryOutput = retryResponse.choices[0]?.message?.content || '';
      cards = validateCards(retryOutput);
    }

    if (!cards || cards.length === 0) {
      // If WebLLM failed retry, fallback to server API for this chunk
      console.warn('WebLLM card generation failed after retry. Fallback to Gemini server...');
      return generateCardsViaServerApi(chunkText, sourceLabel, config);
    }

    return cards;
  } catch (err) {
    console.warn('WebLLM generation error, attempting fallback to Gemini server API:', err);
    return generateCardsViaServerApi(chunkText, sourceLabel, config);
  }
}

/**
 * Calls the server endpoint (/api/generate-cards) powered by Gemini 3.6 Flash.
 */
async function generateCardsViaServerApi(
  chunkText: string,
  sourceLabel: string,
  config?: GenerationConfig,
  mode?: LLMEngineMode
): Promise<RawFlashcard[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  const res = await fetch(`${apiBase}/api/generate-cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chunkText, sourceLabel, config, mode }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server API error: ${res.statusText}`);
  }

  const data = await res.json();
  if (Array.isArray(data.cards) && data.cards.length > 0) {
    return data.cards;
  }
  throw new Error('Server returned empty or invalid flashcard array.');
}

export function getCurrentEngineMode(): LLMEngineMode {
  return currentMode;
}

export function setEngineMode(mode: LLMEngineMode) {
  currentMode = mode;
}
