/**
 * Rough token estimation for chunk sizing.
 * In English/Taglish text, 1 token is roughly 4 characters or 0.75 words.
 */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  const wordCount = text.trim().split(/\s+/).length;
  const charCount = text.length;
  // Blend char-based and word-based estimates
  const charBased = Math.ceil(charCount / 4);
  const wordBased = Math.ceil(wordCount / 0.75);
  return Math.max(charBased, wordBased);
}
