import JSZip from 'jszip';
import { ParsedDocument, SlideOrPage } from '../types';

/**
 * Extracts plain text from XML node contents (<a:t> tags in OpenXML).
 */
function extractTextFromXml(xmlString: string): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  const textNodes = xmlDoc.getElementsByTagName('a:t');
  const lines: string[] = [];
  for (let i = 0; i < textNodes.length; i++) {
    const text = textNodes[i].textContent?.trim();
    if (text) {
      lines.push(text);
    }
  }
  return lines.join(' ');
}

export async function parsePptx(file: File): Promise<ParsedDocument> {
  const zip = new JSZip();
  const zipContent = await zip.loadAsync(file);

  const slideFiles = Object.keys(zipContent.files).filter((filename) =>
    /^ppt\/slides\/slide\d+\.xml$/.test(filename)
  );

  // Sort slides numerically (slide1.xml, slide2.xml, slide10.xml...)
  slideFiles.sort((a, b) => {
    const matchA = a.match(/\d+/);
    const matchB = b.match(/\d+/);
    const numA = matchA ? parseInt(matchA[0], 10) : 0;
    const numB = matchB ? parseInt(matchB[0], 10) : 0;
    return numA - numB;
  });

  const sections: SlideOrPage[] = [];
  let fullText = '';

  for (let idx = 0; idx < slideFiles.length; idx++) {
    const slidePath = slideFiles[idx];
    const slideNum = idx + 1;
    const slideXml = await zipContent.files[slidePath].async('text');
    const slideText = extractTextFromXml(slideXml);

    // Look for corresponding speaker note if exists (ppt/notesSlides/notesSlideX.xml)
    let notesText = '';
    const notePath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
    if (zipContent.files[notePath]) {
      const noteXml = await zipContent.files[notePath].async('text');
      notesText = extractTextFromXml(noteXml);
    }

    let slideContent = `[Slide ${slideNum}]\n${slideText}`;
    if (notesText) {
      slideContent += `\nSpeaker Notes: ${notesText}`;
    }

    sections.push({
      pageNum: slideNum,
      label: `Slide ${slideNum}`,
      text: slideText,
      notes: notesText,
    });

    fullText += slideContent + '\n\n';
  }

  // Fallback if no slides matched the regex structure
  if (fullText.trim().length === 0) {
    fullText = `Presentation: ${file.name}\n(Could not extract text layer from presentation slides)`;
  }

  return {
    text: fullText.trim(),
    label: file.name,
    fileType: 'pptx',
    sections,
  };
}
