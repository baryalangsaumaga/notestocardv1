import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ParsedDocument, SlideOrPage } from '../types';

// Set pdfjs worker source safely using bundled Vite asset or jsdelivr CDN
if (typeof window !== 'undefined' && pdfjsLib) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker || `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.1.200'}/build/pdf.worker.min.mjs`;
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '6.1.200'}/build/pdf.worker.min.mjs`;
  }
}

export async function parsePdf(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

  const numPages = pdfDoc.numPages;
  const sections: SlideOrPage[] = [];
  let fullText = '';

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageStrings = textContent.items
      .map((item: any) => item.str || '')
      .filter((str: string) => str.trim().length > 0);

    const pageText = pageStrings.join(' ');
    sections.push({
      pageNum,
      label: `Page ${pageNum}`,
      text: pageText,
    });

    if (pageText.trim()) {
      fullText += `--- Page ${pageNum} ---\n${pageText}\n\n`;
    }
  }

  return {
    text: fullText.trim(),
    label: file.name,
    fileType: 'pdf',
    sections,
  };
}
