import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const SYSTEM_PROMPT = `You are a flashcard generator for Filipino college and senior high school students studying from their own notes, slides, or textbook excerpts.

Given a chunk of study material, generate flashcards as a JSON array. Follow these rules exactly:

1. Output ONLY a valid JSON array. No preamble, no explanation, no markdown code fences.
2. Each flashcard object has exactly these fields:
   - "question": string
   - "answer": string (concise, 1-3 sentences)
   - "type": one of "recall", "application", "misconception"
   - "difficulty": one of "easy", "medium", "hard"
3. Generate between 3 and 6 cards per chunk, depending on how much distinct content it contains. Do not pad with filler cards if the content is thin.
4. Card type mix:
   - "recall": tests a definition, fact, or term directly stated in the material.
   - "application": asks the student to apply a concept to a new scenario or solve a problem, not just repeat a definition.
   - "misconception": targets a common mistake or confusion students have on this topic (e.g. "True or false, with explanation" or "Why is X NOT Y").
   - Include at least one "application" or "misconception" card if the material supports it. Don't make every card a plain definition.
5. Write in the same language/register as the source material. If the source is in English, respond in English. If the source is in Filipino or Taglish, respond in Filipino or Taglish. Do not translate the student's material into a different language than it was written in.
6. Never invent facts not present in or reasonably inferable from the source text. If the chunk is too short or unclear to make good cards, return fewer cards rather than fabricating content.
7. Keep questions self-contained — a student reviewing the card later, without the original notes, must be able to understand what's being asked.`;

const EXAMPLE_INPUT = `Osmosis is the movement of water molecules from an area of low solute concentration
to an area of high solute concentration through a selectively permeable membrane.
This process is passive and does not require energy (ATP). Plant cells rely on
osmosis to maintain turgor pressure, which keeps the cell wall rigid.`;

const EXAMPLE_OUTPUT = JSON.stringify([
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
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  const PORT = 3000;

  // Lazy-initialize Gemini AI client
  let aiClient: GoogleGenAI | null = null;
  function getAiClient(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY environment variable is missing.');
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return aiClient;
  }

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', hasGeminiKey: !!process.env.GEMINI_API_KEY });
  });

  // API endpoint to generate flashcards from a chunk using Gemini 3.6 Flash
  app.post('/api/generate-cards', async (req, res) => {
    try {
      const { chunkText, sourceLabel, config } = req.body;

      if (!chunkText || typeof chunkText !== 'string') {
        res.status(400).json({ error: 'chunkText is required' });
        return;
      }

      let cards: any[] = [];
      const ai = getAiClient();

      let customSystemPrompt = SYSTEM_PROMPT;
      if (config && Array.isArray(config.flashcardTypes) && config.flashcardTypes.length > 0) {
        customSystemPrompt += `\n\nUSER SELECTION REQUIREMENT: Only generate flashcards with "type" matching one of: [${config.flashcardTypes.join(', ')}].`;
      }

      const userPrompt = `Source: ${sourceLabel || 'Notes'}\n\nGenerate flashcards for this material:\n\n${chunkText}`;

      const callGeminiWithRetry = async (params: any, maxRetries = 2) => {
        let attempt = 0;
        while (attempt <= maxRetries) {
          try {
            return await ai.models.generateContent(params);
          } catch (err: any) {
            attempt++;
            const isRateLimit =
              err?.status === 'RESOURCE_EXHAUSTED' ||
              err?.code === 429 ||
              (err?.message &&
                (err.message.includes('429') ||
                  err.message.includes('quota') ||
                  err.message.includes('RESOURCE_EXHAUSTED')));

            if (isRateLimit && attempt <= maxRetries) {
              const waitMs = 1500 * attempt;
              console.warn(
                `[Gemini API Rate Limit] Attempt ${attempt}/${maxRetries}. Waiting ${waitMs}ms...`
              );
              await new Promise((resolve) => setTimeout(resolve, waitMs));
            } else {
              throw err;
            }
          }
        }
        throw new Error('Gemini API rate limit exceeded');
      };

      const response = await callGeminiWithRetry({
        model: 'gemini-3.6-flash',
        contents: [
          { role: 'user', parts: [{ text: EXAMPLE_INPUT }] },
          { role: 'model', parts: [{ text: EXAMPLE_OUTPUT }] },
          { role: 'user', parts: [{ text: userPrompt }] },
        ],
        config: {
          systemInstruction: customSystemPrompt,
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text || '';
      
      try {
        const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed)) {
          cards = parsed;
        } else if (parsed && typeof parsed === 'object') {
          for (const key of Object.keys(parsed)) {
            if (Array.isArray(parsed[key])) {
              cards = parsed[key];
              break;
            }
          }
        }
      } catch (parseErr) {
        console.warn('Gemini JSON parse error:', parseErr);
      }

      // Filter and sanitize cards
      const validCards = cards
        .filter((c: any) => c && c.question && c.answer)
        .map((c: any) => ({
          question: String(c.question).trim(),
          answer: String(c.answer).trim(),
          type: ['recall', 'application', 'misconception'].includes(String(c.type).toLowerCase())
            ? String(c.type).toLowerCase()
            : 'recall',
          difficulty: ['easy', 'medium', 'hard'].includes(String(c.difficulty).toLowerCase())
            ? String(c.difficulty).toLowerCase()
            : 'medium',
        }));

      res.json({ cards: validCards });
    } catch (err: any) {
      console.error('Card generation error:', err);
      res.status(500).json({ error: err.message || 'Failed to generate flashcards' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Notes-to-Flashcards server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
