import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import { ParsedDocument, SlideOrPage } from '../types';

if (typeof window !== 'undefined' && pdfjsLib) {
  try {
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker || `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.1.200'}/build/pdf.worker.min.mjs`;
    }
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.1.200'}/build/pdf.worker.min.mjs`;
  }
}

export async function parsePdfWithOcr(
  file: File,
  onProgress?: (percent: number, statusText: string) => void
): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

  const numPages = pdfDoc.numPages;
  const sections: SlideOrPage[] = [];
  let fullText = '';

  if (onProgress) onProgress(5, 'Initializing OCR worker...');
  const worker = await createWorker('eng');

  try {
    for (let pageNum = 1; pageNum <= Math.min(numPages, 10); pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      if (context) {
        await page.render({ canvasContext: context, viewport, canvas } as any).promise;
        const progressPct = Math.round(10 + ((pageNum - 1) / numPages) * 85);
        if (onProgress) onProgress(progressPct, `Running OCR on Page ${pageNum} of ${numPages}...`);

        const ret = await worker.recognize(canvas);
        const pageText = ret.data.text.trim();

        sections.push({
          pageNum,
          label: `Page ${pageNum} (OCR)`,
          text: pageText,
        });

        if (pageText) {
          fullText += `--- Page ${pageNum} (OCR) ---\n${pageText}\n\n`;
        }
      }
    }
  } finally {
    await worker.terminate();
  }

  if (onProgress) onProgress(100, 'OCR Extraction complete');

  return {
    text: fullText.trim(),
    label: `${file.name} (Scanned OCR)`,
    fileType: 'pdf',
    sections,
  };
}
