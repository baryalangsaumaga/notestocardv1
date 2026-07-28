import { Chunk, ParsedDocument } from '../types';
import { estimateTokenCount } from '../utils/tokenEstimate';

const TARGET_CHUNK_TOKENS = 1000; // ~1000 tokens target
const MAX_CHUNK_TOKENS = 1400;

export function createChunks(doc: ParsedDocument): Chunk[] {
  let chunks: Chunk[] = [];

  // If sections exist (e.g. slides, pages, paragraphs), chunk by sections
  if (doc.sections && doc.sections.length > 0) {
    let currentText = '';
    let startLabel = doc.sections[0].label;
    let endLabel = doc.sections[0].label;
    let currentTokenCount = 0;

    for (let i = 0; i < doc.sections.length; i++) {
      const sec = doc.sections[i];
      const secText = sec.notes
        ? `${sec.label}: ${sec.text}\nSpeaker Notes: ${sec.notes}`
        : `${sec.label}: ${sec.text}`;
      const secTokens = estimateTokenCount(secText);

      if (currentTokenCount + secTokens > MAX_CHUNK_TOKENS && currentText.trim().length > 0) {
        // Finalize current chunk
        const sourceLabel = startLabel === endLabel ? `${doc.label} — ${startLabel}` : `${doc.label} — ${startLabel} to ${endLabel}`;
        chunks.push({
          text: currentText.trim(),
          sourceLabel,
          chunkIndex: chunks.length,
          tokenCount: currentTokenCount,
        });

        // Start new chunk
        currentText = secText + '\n\n';
        startLabel = sec.label;
        endLabel = sec.label;
        currentTokenCount = secTokens;
      } else {
        currentText += secText + '\n\n';
        endLabel = sec.label;
        currentTokenCount += secTokens;
      }
    }

    if (currentText.trim().length > 0) {
      const sourceLabel = startLabel === endLabel ? `${doc.label} — ${startLabel}` : `${doc.label} — ${startLabel} to ${endLabel}`;
      chunks.push({
        text: currentText.trim(),
        sourceLabel,
        chunkIndex: chunks.length,
        tokenCount: currentTokenCount,
      });
    }
  } else {
    // Split continuous text by double newlines or sentences
    const paragraphs = doc.text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    let currentText = '';
    let currentTokenCount = 0;
    let sectionStartIdx = 1;
    let sectionEndIdx = 1;

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      const pTokens = estimateTokenCount(p);

      if (currentTokenCount + pTokens > MAX_CHUNK_TOKENS && currentText.trim().length > 0) {
        const sourceLabel = `${doc.label} — Paragraphs ${sectionStartIdx}-${sectionEndIdx}`;
        chunks.push({
          text: currentText.trim(),
          sourceLabel,
          chunkIndex: chunks.length,
          tokenCount: currentTokenCount,
        });

        currentText = p + '\n\n';
        currentTokenCount = pTokens;
        sectionStartIdx = i + 1;
        sectionEndIdx = i + 1;
      } else {
        currentText += p + '\n\n';
        currentTokenCount += pTokens;
        sectionEndIdx = i + 1;
      }
    }

    if (currentText.trim().length > 0) {
      const sourceLabel = `${doc.label} — Section ${sectionStartIdx}-${sectionEndIdx}`;
      chunks.push({
        text: currentText.trim(),
        sourceLabel,
        chunkIndex: chunks.length,
        tokenCount: currentTokenCount,
      });
    }
  }

  if (chunks.length === 0) {
    chunks = [
      {
        text: doc.text,
        sourceLabel: doc.label,
        chunkIndex: 0,
        tokenCount: estimateTokenCount(doc.text),
      },
    ];
  }

  // Consolidate chunks if > 5 to prevent rate limit spikes on API
  if (chunks.length > 5) {
    const merged: Chunk[] = [];
    for (let i = 0; i < chunks.length; i += 2) {
      if (i + 1 < chunks.length) {
        const c1 = chunks[i];
        const c2 = chunks[i + 1];
        merged.push({
          text: `${c1.text}\n\n${c2.text}`,
          sourceLabel: `${c1.sourceLabel} & ${c2.sourceLabel}`,
          chunkIndex: merged.length,
          tokenCount: c1.tokenCount + c2.tokenCount,
        });
      } else {
        const c1 = chunks[i];
        merged.push({
          ...c1,
          chunkIndex: merged.length,
        });
      }
    }
    chunks = merged;
  }

  return chunks;
}
