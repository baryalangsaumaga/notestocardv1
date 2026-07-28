import mammoth from 'mammoth';
import { ParsedDocument } from '../types';

export async function parseDocx(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const rawText = result.value || '';

  // Split into paragraphs / logical sections if possible
  const paragraphs = rawText.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const sections = paragraphs.map((p, idx) => ({
    pageNum: idx + 1,
    label: `Section ${idx + 1}`,
    text: p.trim(),
  }));

  return {
    text: rawText,
    label: file.name,
    fileType: 'docx',
    sections,
  };
}
