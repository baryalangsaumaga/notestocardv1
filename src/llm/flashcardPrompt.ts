import { GenerationConfig, FlashcardType } from '../types';

export const SYSTEM_PROMPT = `You are a flashcard generator for Filipino college and senior high school students studying from their own notes, slides, or textbook excerpts.

Given a chunk of study material, generate flashcards as a JSON array. Follow these rules exactly:

1. Output ONLY a valid JSON array. No preamble, no explanation, no markdown code fences.
2. Each flashcard object has exactly these fields:
   - "question": string
   - "answer": string (concise, 1-3 sentences)
   - "type": one of "recall", "application", "misconception"
   - "difficulty": one of "easy", "medium", "hard"
3. Generate high quality cards from the material. Do not pad with filler cards if the content is thin.
4. Card type mix:
   - "recall": tests a definition, fact, or term directly stated in the material.
   - "application": asks the student to apply a concept to a new scenario or solve a problem, not just repeat a definition.
   - "misconception": targets a common mistake or confusion students have on this topic.
5. Write in the same language/register as the source material.
6. Never invent facts not present in or reasonably inferable from the source text.
7. Keep questions self-contained — a student reviewing the card later, without the original notes, must be able to understand what's being asked.`;

export const EXAMPLE_INPUT = `Osmosis is the movement of water molecules from an area of low solute concentration
to an area of high solute concentration through a selectively permeable membrane.
This process is passive and does not require energy (ATP). Plant cells rely on
osmosis to maintain turgor pressure, which keeps the cell wall rigid.`;

export const EXAMPLE_OUTPUT = JSON.stringify(
  [
    {
      question: "What is osmosis?",
      answer: "The movement of water molecules from an area of low solute concentration to an area of high solute concentration through a selectively permeable membrane.",
      type: "recall",
      difficulty: "easy"
    },
    {
      question: "Does osmosis require ATP? Explain why or why not.",
      answer: "No. Osmosis is a passive process — water moves down its concentration gradient without the cell spending energy.",
      type: "misconception",
      difficulty: "medium"
    },
    {
      question: "A wilting plant is placed in pure water. Predict what happens to its cells and explain using osmosis.",
      answer: "Water will move into the cells by osmosis since the surrounding water has a lower solute concentration than the cell interior, restoring turgor pressure and making the plant firm again.",
      type: "application",
      difficulty: "hard"
    }
  ],
  null,
  2
);

export function buildFlashcardMessages(
  chunkText: string,
  sourceLabel: string,
  config?: GenerationConfig
) {
  let customInstruction = SYSTEM_PROMPT;

  if (config) {
    const typesStr = config.flashcardTypes && config.flashcardTypes.length > 0
      ? config.flashcardTypes.join(', ')
      : 'recall, application, misconception';
    
    customInstruction += `\n8. USER SELECTION REQUIREMENT: Only generate flashcard types from this set: [${typesStr}]. Target approximately ${Math.max(1, Math.round(config.flashcardCount / 2))} cards for this section.`;
  }

  return [
    { role: 'system', content: customInstruction },
    { role: 'user', content: EXAMPLE_INPUT },
    { role: 'assistant', content: EXAMPLE_OUTPUT },
    {
      role: 'user',
      content: `Source: ${sourceLabel}\n\nGenerate flashcards for this material:\n\n${chunkText}`
    }
  ];
}
