import React, { useState, useMemo } from 'react';
import { Deck, Flashcard, QuizType, FlashcardDifficulty } from '../types';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Award,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Check,
  X,
  Filter,
  ListOrdered,
  Shuffle,
} from 'lucide-react';

interface Props {
  deck: Deck;
  onBack: () => void;
}

export interface DynamicQuizItem {
  id: string;
  card: Flashcard;
  type: QuizType;
  question: string;
  correctAnswer: string;
  options?: string[]; // Multiple choice options
  matchingPairs?: { term: string; definition: string }[]; // Matching type
  enumerationItems?: string[]; // Enumeration type
  isTrueStatement?: boolean; // True or False
}

export const QuizMode: React.FC<Props> = ({ deck, onBack }) => {
  // Configurable Quiz filters
  const [selectedFormat, setSelectedFormat] = useState<QuizType | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<FlashcardDifficulty | 'all'>('all');
  const [itemCount, setItemCount] = useState<number>(() => Math.min(10, Math.max(5, deck.cards.length)));

  // Build Quiz items from deck cards
  const generateQuizQuestions = (
    cards: Flashcard[],
    targetFormat: QuizType | 'all',
    targetDiff: FlashcardDifficulty | 'all',
    limit: number
  ): DynamicQuizItem[] => {
    let pool = [...cards];
    if (targetDiff !== 'all') {
      pool = pool.filter((c) => c.difficulty === targetDiff);
    }
    if (pool.length === 0) pool = [...cards];

    const shuffled = [...pool].sort(() => 0.5 - Math.random()).slice(0, limit);
    const allAnswers = cards.map((c) => c.answer);

    const availableFormats: QuizType[] = [
      'multiple-choice',
      'fill-in-blank',
      'true-false',
      'matching',
      'enumeration',
    ];

    return shuffled.map((card, idx) => {
      let qType: QuizType = targetFormat === 'all'
        ? availableFormats[idx % availableFormats.length]
        : targetFormat;

      if (qType === 'multiple-choice') {
        const wrongPool = allAnswers.filter((a) => a !== card.answer);
        const wrong = wrongPool.sort(() => 0.5 - Math.random()).slice(0, 3);
        const options = [card.answer, ...wrong].sort(() => 0.5 - Math.random());
        return {
          id: `q_${idx}`,
          card,
          type: 'multiple-choice',
          question: card.question,
          correctAnswer: card.answer,
          options,
        };
      }

      if (qType === 'true-false') {
        const isTrue = Math.random() > 0.5;
        let statement = card.question;
        let answer = isTrue ? 'TRUE' : 'FALSE';

        if (!isTrue && pool.length > 1) {
          const otherCard = pool.find((c) => c.id !== card.id);
          if (otherCard) {
            statement = `${card.question} (Answer: ${otherCard.answer.substring(0, 60)}...)`;
          }
        } else {
          statement = `${card.question} (Answer: ${card.answer})`;
        }

        return {
          id: `q_${idx}`,
          card,
          type: 'true-false',
          question: `True or False: ${statement}`,
          correctAnswer: answer,
          isTrueStatement: isTrue,
        };
      }

      if (qType === 'matching') {
        const pairsPool = pool.slice(0, 3).map((c) => ({
          term: c.question.length > 30 ? c.question.substring(0, 30) + '...' : c.question,
          definition: c.answer.length > 40 ? c.answer.substring(0, 40) + '...' : c.answer,
        }));

        return {
          id: `q_${idx}`,
          card,
          type: 'matching',
          question: `Match the concept with its correct definition:`,
          correctAnswer: card.answer,
          matchingPairs: pairsPool,
        };
      }

      if (qType === 'enumeration') {
        const items = card.answer
          .split(/[,;\n]/)
          .map((s) => s.trim())
          .filter((s) => s.length > 1);

        return {
          id: `q_${idx}`,
          card,
          type: 'enumeration',
          question: `List/Identify key points for: ${card.question}`,
          correctAnswer: card.answer,
          enumerationItems: items.length > 1 ? items : [card.answer],
        };
      }

      // Default: fill-in-blank
      return {
        id: `q_${idx}`,
        card,
        type: 'fill-in-blank',
        question: `Fill in or write the answer for: ${card.question}`,
        correctAnswer: card.answer,
      };
    });
  };

  const [questions, setQuestions] = useState<DynamicQuizItem[]>(() =>
    generateQuizQuestions(deck.cards, selectedFormat, selectedDifficulty, itemCount)
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userInput, setUserInput] = useState<string>('');
  const [selectedMcOption, setSelectedMcOption] = useState<string | null>(null);
  const [selectedTrueFalse, setSelectedTrueFalse] = useState<'TRUE' | 'FALSE' | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [userAnswers, setUserAnswers] = useState<
    { questionId: string; isCorrect: boolean; selected: string; correct: string }[]
  >([]);
  const [isCompleted, setIsCompleted] = useState(false);

  const currentQ = questions[currentIndex];

  const handleRestartQuiz = () => {
    setQuestions(
      generateQuizQuestions(deck.cards, selectedFormat, selectedDifficulty, itemCount)
    );
    setCurrentIndex(0);
    setUserInput('');
    setSelectedMcOption(null);
    setSelectedTrueFalse(null);
    setIsAnswered(false);
    setUserAnswers([]);
    setIsCompleted(false);
  };

  const handleSubmitAnswer = () => {
    if (isAnswered || !currentQ) return;

    let isCorrect = false;
    let selectedText = '';

    if (currentQ.type === 'multiple-choice') {
      if (!selectedMcOption) return;
      selectedText = selectedMcOption;
      isCorrect = selectedMcOption === currentQ.correctAnswer;
    } else if (currentQ.type === 'true-false') {
      if (!selectedTrueFalse) return;
      selectedText = selectedTrueFalse;
      isCorrect = selectedTrueFalse === currentQ.correctAnswer;
    } else {
      selectedText = userInput.trim();
      const normInput = userInput.toLowerCase().trim();
      const normCorrect = currentQ.correctAnswer.toLowerCase().trim();
      isCorrect = normCorrect.includes(normInput) && normInput.length > 1;
    }

    setUserAnswers((prev) => [
      ...prev,
      {
        questionId: currentQ.id,
        isCorrect,
        selected: selectedText,
        correct: currentQ.correctAnswer,
      },
    ]);

    setIsAnswered(true);
  };

  const handleNextQuestion = () => {
    setUserInput('');
    setSelectedMcOption(null);
    setSelectedTrueFalse(null);
    setIsAnswered(false);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const correctCount = userAnswers.filter((a) => a.isCorrect).length;
  const scorePercent =
    userAnswers.length > 0 ? Math.round((correctCount / userAnswers.length) * 100) : 0;

  if (questions.length === 0 || !currentQ) {
    return (
      <div className="bg-[#F1F0ED] border-2 border-[#141414] p-8 text-center max-w-lg mx-auto my-12 font-mono">
        <h3 className="text-xs font-bold uppercase text-[#141414]">No Quiz Questions Available</h3>
        <p className="text-[11px] text-zinc-600 mt-2 uppercase">
          Try resetting filters or adding cards to this deck.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-[#141414] text-[#E4E3E0] font-bold text-xs uppercase"
        >
          Return to Deck List
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 font-mono">
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-[#141414]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] px-2 py-1 border border-[#141414] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Quiz
        </button>

        <span className="text-xs font-bold uppercase text-[#141414]">
          {deck.title} Practice Quiz
        </span>

        <button
          type="button"
          onClick={handleRestartQuiz}
          className="p-1 border border-[#141414] bg-white hover:bg-[#EBE9E4] text-[#141414]"
          title="Restart Quiz"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Filter and Item Count Control Strip */}
      <div className="bg-[#F1F0ED] border border-[#141414] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold uppercase text-[#141414]">Format:</span>
          <select
            value={selectedFormat}
            onChange={(e) => {
              setSelectedFormat(e.target.value as any);
              setQuestions(generateQuizQuestions(deck.cards, e.target.value as any, selectedDifficulty, itemCount));
              setCurrentIndex(0);
              setIsAnswered(false);
            }}
            className="bg-white border border-[#141414] text-[10px] font-bold uppercase px-2 py-1 text-[#141414]"
          >
            <option value="all">All Formats Mix</option>
            <option value="multiple-choice">Multiple Choice</option>
            <option value="fill-in-blank">Fill in the Blank</option>
            <option value="matching">Matching Type</option>
            <option value="enumeration">Enumeration</option>
            <option value="true-false">True or False</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase text-[#141414]">Items: {itemCount}</span>
          <input
            type="range"
            min={3}
            max={Math.max(5, deck.cards.length)}
            value={itemCount}
            onChange={(e) => {
              const count = Number(e.target.value);
              setItemCount(count);
              setQuestions(generateQuizQuestions(deck.cards, selectedFormat, selectedDifficulty, count));
              setCurrentIndex(0);
              setIsAnswered(false);
            }}
            className="w-24 accent-[#141414]"
          />
        </div>
      </div>

      {!isCompleted ? (
        <div className="bg-[#F1F0ED] border-2 border-[#141414] p-5 space-y-4 shadow-[4px_4px_0px_#141414]">
          {/* Progress Header */}
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#141414] pb-3 border-b border-[#141414]">
            <span>
              Item {currentIndex + 1} of {questions.length}
            </span>
            <span className="bg-[#FFD700] px-2.5 py-0.5 border border-[#141414]">
              Format: {currentQ.type.toUpperCase()}
            </span>
          </div>

          {/* Question Text */}
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">
              QUESTION #{currentIndex + 1}
            </span>
            <h3 className="text-sm sm:text-base font-bold text-[#141414] leading-relaxed font-serif">
              {currentQ.question}
            </h3>
          </div>

          {/* FORMAT 1: Multiple Choice */}
          {currentQ.type === 'multiple-choice' && currentQ.options && (
            <div className="space-y-2">
              {currentQ.options.map((option, idx) => {
                const isSelected = selectedMcOption === option;
                const isCorrectOption = option === currentQ.correctAnswer;

                let btnStyle = 'border-[#141414] bg-white hover:bg-[#EBE9E4] text-[#141414]';
                if (isAnswered) {
                  if (isCorrectOption) {
                    btnStyle = 'border-2 border-[#141414] bg-[#99FF99] text-[#141414] font-bold';
                  } else if (isSelected) {
                    btnStyle = 'border-2 border-[#141414] bg-[#FF4444] text-white font-bold';
                  } else {
                    btnStyle = 'border-[#141414] bg-white opacity-40';
                  }
                } else if (isSelected) {
                  btnStyle = 'border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] font-bold';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => setSelectedMcOption(option)}
                    className={`w-full p-3 border text-xs text-left transition-all flex items-start justify-between gap-3 ${btnStyle}`}
                  >
                    <span>{option}</span>
                    {isAnswered && isCorrectOption && (
                      <CheckCircle2 className="w-4 h-4 text-[#141414] shrink-0 mt-0.5" />
                    )}
                    {isAnswered && isSelected && !isCorrectOption && (
                      <XCircle className="w-4 h-4 text-white shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* FORMAT 2: True or False */}
          {currentQ.type === 'true-false' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedTrueFalse('TRUE')}
                  className={`p-4 border-2 border-[#141414] font-bold text-sm uppercase transition-all ${
                    selectedTrueFalse === 'TRUE'
                      ? 'bg-[#141414] text-[#E4E3E0]'
                      : 'bg-white text-[#141414] hover:bg-[#99FF99]/30'
                  }`}
                >
                  TRUE
                </button>
                <button
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedTrueFalse('FALSE')}
                  className={`p-4 border-2 border-[#141414] font-bold text-sm uppercase transition-all ${
                    selectedTrueFalse === 'FALSE'
                      ? 'bg-[#141414] text-[#E4E3E0]'
                      : 'bg-white text-[#141414] hover:bg-[#FF4444]/30'
                  }`}
                >
                  FALSE
                </button>
              </div>

              {isAnswered && (
                <div className="p-3 bg-white border border-[#141414] text-xs">
                  <span className="font-bold text-[#141414] uppercase text-[10px] block mb-1">
                    Correct Answer:
                  </span>
                  <p className="font-bold text-[#141414]">{currentQ.correctAnswer}</p>
                </div>
              )}
            </div>
          )}

          {/* FORMAT 3: Matching Type */}
          {currentQ.type === 'matching' && currentQ.matchingPairs && (
            <div className="space-y-3">
              <p className="text-[10px] font-bold uppercase text-zinc-600">
                Study pair references below:
              </p>
              <div className="space-y-2">
                {currentQ.matchingPairs.map((pair, idx) => (
                  <div key={idx} className="p-2.5 bg-white border border-[#141414] text-xs grid grid-cols-2 gap-2">
                    <span className="font-bold text-[#141414] border-r border-[#141414] pr-2">
                      {pair.term}
                    </span>
                    <span className="text-zinc-800">{pair.definition}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-[#141414]">
                  Write your answer / summary:
                </label>
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="TYPE YOUR ANSWER..."
                  disabled={isAnswered}
                  className="w-full p-2.5 bg-white border border-[#141414] text-xs font-bold text-[#141414] focus:outline-none"
                />
              </div>

              {isAnswered && (
                <div className="p-3 bg-white border border-[#141414] text-xs">
                  <span className="font-bold uppercase text-[10px] block mb-1">Full Answer:</span>
                  <p className="font-semibold text-[#141414]">{currentQ.correctAnswer}</p>
                </div>
              )}
            </div>
          )}

          {/* FORMAT 4: Enumeration / List */}
          {currentQ.type === 'enumeration' && (
            <div className="space-y-3">
              {currentQ.enumerationItems && currentQ.enumerationItems.length > 1 && (
                <div className="p-2.5 bg-white border border-[#141414] text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                    Expected Item Count: {currentQ.enumerationItems.length} Key Points
                  </span>
                </div>
              )}

              <textarea
                rows={3}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="TYPE KEY POINTS / ENUMERATION ANSWER..."
                disabled={isAnswered}
                className="w-full p-3 bg-white border border-[#141414] text-xs font-bold text-[#141414] focus:outline-none placeholder-zinc-400"
              />

              {isAnswered && (
                <div className="p-3 bg-white border border-[#141414] text-xs">
                  <span className="font-bold text-[#141414] uppercase text-[10px] block mb-1">
                    Key Answer Points:
                  </span>
                  <p className="font-semibold text-[#141414]">{currentQ.correctAnswer}</p>
                </div>
              )}
            </div>
          )}

          {/* FORMAT 5: Fill in the Blank */}
          {currentQ.type === 'fill-in-blank' && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="TYPE YOUR ANSWER HERE..."
                disabled={isAnswered}
                className="w-full p-3 bg-white border border-[#141414] text-xs font-bold text-[#141414] focus:outline-none placeholder-zinc-400"
              />

              {isAnswered && (
                <div className="p-3 bg-white border border-[#141414] text-xs">
                  <span className="font-bold text-[#141414] uppercase text-[10px] block mb-1">
                    Correct Answer:
                  </span>
                  <p className="font-semibold text-[#141414]">{currentQ.correctAnswer}</p>
                </div>
              )}
            </div>
          )}

          {/* Footer Submit / Next Controls */}
          <div className="pt-3 border-t border-[#141414] flex justify-end">
            {!isAnswered ? (
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={
                  currentQ.type === 'multiple-choice'
                    ? !selectedMcOption
                    : currentQ.type === 'true-false'
                    ? !selectedTrueFalse
                    : !userInput.trim()
                }
                className="px-5 py-2 bg-[#141414] hover:bg-zinc-800 disabled:opacity-40 text-[#E4E3E0] font-bold text-xs uppercase border border-[#141414] transition-all"
              >
                Submit Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-5 py-2 bg-[#FFD700] hover:bg-yellow-400 text-[#141414] font-bold text-xs uppercase border border-[#141414] transition-all"
              >
                {currentIndex + 1 < questions.length ? 'Next Question →' : 'View Quiz Results'}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Quiz Results Breakdown */
        <div className="bg-[#F1F0ED] border-2 border-[#141414] p-6 text-center space-y-5">
          <div className="w-12 h-12 bg-[#141414] text-[#E4E3E0] flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase text-[#141414]">Quiz Completed!</h2>
            <p className="text-[11px] text-zinc-600 uppercase mt-0.5">
              Performance breakdown for {deck.title}
            </p>
          </div>

          <div className="bg-white p-4 border border-[#141414] flex justify-around text-center uppercase font-bold">
            <div>
              <span className="text-zinc-500 text-[10px] block mb-1">Score</span>
              <span className="text-xl font-black text-[#141414]">
                {scorePercent}%
              </span>
            </div>
            <div className="border-r border-[#141414]"></div>
            <div>
              <span className="text-zinc-500 text-[10px] block mb-1">Correct</span>
              <span className="text-xl font-black text-[#141414]">
                {correctCount} / {questions.length}
              </span>
            </div>
          </div>

          {/* Detailed Question Review */}
          <div className="text-left space-y-2">
            <h4 className="text-[10px] font-bold text-[#141414] uppercase tracking-wider">
              Question Breakdown
            </h4>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const ans = userAnswers[idx];
                const isCorrect = ans?.isCorrect;

                return (
                  <div
                    key={idx}
                    className={`p-2.5 border text-xs flex items-start justify-between gap-3 ${
                      isCorrect
                        ? 'bg-[#99FF99]/30 border-[#141414] text-[#141414]'
                        : 'bg-[#FF4444]/20 border-[#141414] text-[#141414]'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-[#141414]">{q.question}</div>
                      <div className="mt-0.5 text-[10px] text-zinc-700">
                        Answer: {q.correctAnswer}
                      </div>
                    </div>

                    {isCorrect ? (
                      <Check className="w-4 h-4 text-[#141414] shrink-0 mt-0.5" />
                    ) : (
                      <X className="w-4 h-4 text-[#FF4444] shrink-0 mt-0.5" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="flex-1 py-2 bg-[#141414] text-[#E4E3E0] font-bold text-xs uppercase hover:bg-zinc-800 transition-colors"
            >
              Retake Practice Quiz
            </button>
            <button
              type="button"
              onClick={onBack}
              className="flex-1 py-2 bg-white border border-[#141414] text-[#141414] font-bold text-xs uppercase hover:bg-[#EBE9E4] transition-colors"
            >
              Return to Deck List
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
