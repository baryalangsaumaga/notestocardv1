import { ParsedDocument } from '../types';
import { parseDocx } from './docxParser';
import { parsePptx } from './pptxParser';
import { parsePdf } from './pdfParser';
import { parsePdfWithOcr } from './pdfOcrParser';
import { createWorker } from 'tesseract.js';

export async function parseFile(
  file: File,
  onProgress?: (percent: number, statusText: string) => void
): Promise<ParsedDocument> {
  const fileName = file.name.toLowerCase();

  if (onProgress) onProgress(10, `Reading ${file.name}...`);

  if (fileName.endsWith('.docx')) {
    const doc = await parseDocx(file);
    if (onProgress) onProgress(100, 'Parsed DOCX file');
    return doc;
  }

  if (fileName.endsWith('.pptx')) {
    const doc = await parsePptx(file);
    if (onProgress) onProgress(100, 'Parsed PPTX presentation');
    return doc;
  }

  if (fileName.endsWith('.pdf')) {
    if (onProgress) onProgress(30, 'Extracting text layer from PDF...');
    let doc = await parsePdf(file);

    // If extracted text is under 50 chars, fallback to OCR
    if (doc.text.length < 50) {
      if (onProgress) onProgress(40, 'PDF text layer sparse or scanned. Falling back to OCR...');
      doc = await parsePdfWithOcr(file, onProgress);
    } else {
      if (onProgress) onProgress(100, 'Parsed PDF text layer');
    }
    return doc;
  }

  if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
    const text = await file.text();
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    const sections = paragraphs.map((p, idx) => ({
      pageNum: idx + 1,
      label: `Section ${idx + 1}`,
      text: p.trim(),
    }));

    if (onProgress) onProgress(100, 'Read text document');
    return {
      text,
      label: file.name,
      fileType: fileName.endsWith('.md') ? 'md' : 'txt',
      sections,
    };
  }

  // Check if image file
  if (/\.(png|jpe?g|webp|bmp)$/i.test(fileName)) {
    if (onProgress) onProgress(20, 'Recognizing text from image with OCR...');
    const worker = await createWorker('eng');
    try {
      const ret = await worker.recognize(file);
      const text = ret.data.text.trim();
      if (onProgress) onProgress(100, 'Image OCR complete');
      return {
        text,
        label: file.name,
        fileType: 'image',
        sections: [
          {
            pageNum: 1,
            label: 'Image OCR Text',
            text,
          },
        ],
      };
    } finally {
      await worker.terminate();
    }
  }

  throw new Error(`Unsupported file type: ${file.name}. Please upload PDF, DOCX, PPTX, TXT, MD, or Image files.`);
}
