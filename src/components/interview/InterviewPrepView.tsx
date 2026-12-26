import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Shuffle, Timer, XCircle } from 'lucide-react';
import { INTERVIEW_TOPICS } from '../../data/interviewTopics';
import { useProgressStore } from '../../store/useProgressStore';

interface Flashcard {
  id: string;
  topic: string;
  front: string;
  back: string;
}

const FLASHCARDS: Flashcard[] = [
  {
    id: 'fc1',
    topic: 'Processes',
    front: 'What is private to each thread vs. shared inside one process?',
    back: 'Private: Call Stack, Registers, Program Counter (PC). Shared: Code (.text), Data, Heap, Open File Descriptors.',
  },
  {
    id: 'fc2',
    topic: 'Processes',
    front: 'Why is a process context switch slower than a thread context switch?',
    back: 'A process switch swaps the page table pointer (CR3) and flushes/invalidates cached TLB entries; threads share one address space.',
  },
  {
    id: 'fc3',
    topic: 'Scheduling',
    front: 'What happens to Round Robin when quantum q is too large vs. too small?',
    back: 'Too large → degrades into FCFS (poor response time). Too small → high context-switch overhead tanks throughput.',
  },
  {
    id: 'fc4',
    topic: 'Scheduling',
    front: 'How do schedulers eliminate starvation in Priority Scheduling?',
    back: 'Aging — gradually boost the effective priority of a process the longer it waits in the Ready Queue.',
  },
  {
    id: 'fc5',
    topic: 'Concurrency',
    front: 'Mutex vs. Binary Semaphore — what is the real difference?',
    back: 'A Mutex enforces strict ownership (only the locking thread may unlock it, supports priority inheritance). A Semaphore is a signaling counter.',
  },
  {
    id: 'fc6',
    topic: 'Concurrency',
    front: 'When should you pick a Spinlock over a sleeping Mutex?',
    back: 'Only on multi-core CPUs when the lock hold time is shorter than sleeping and waking a thread (~microseconds).',
  },
  {
    id: 'fc7',
    topic: 'Deadlocks',
    front: 'Name Coffman’s 4 necessary conditions (M-H-N-C).',
    back: 'Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait. Break any one condition to prevent deadlock.',
  },
  {
    id: 'fc8',
    topic: 'Deadlocks',
    front: 'Does a cycle in a Resource Allocation Graph always imply deadlock?',
    back: 'Only for single-instance resources. With multiple instances, a cycle is necessary but NOT sufficient.',
  },
  {
    id: 'fc9',
    topic: 'Memory',
    front: 'What is the EMAT formula with a TLB hit ratio h?',
    back: 'EMAT = h × (t_TLB + t_RAM) + (1 − h) × (t_TLB + 2 × t_RAM). Hit = 1 RAM trip; Miss = 2 RAM trips.',
  },
  {
    id: 'fc10',
    topic: 'Memory',
    front: 'Why is LRU immune to Belady’s Anomaly while FIFO is not?',
    back: 'LRU is a stack algorithm (frames for k ⊆ frames for k+1). FIFO lacks the inclusion property.',
  },
];

export const InterviewPrepView: React.FC = () => {
  const [subTab, setSubTab] = useState<'flashcards' | 'rapid'>('flashcards');
  const markObjective = useProgressStore((s) => s.markObjective);

  // Flashcards
  const [cards, setCards] = useState<Flashcard[]>(FLASHCARDS);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Timed Rapid-Fire
  const allQuestions = useMemo(
    () =>
      INTERVIEW_TOPICS.flatMap((t) =>
        t.quiz.map((q) => ({ ...q, topicLabel: t.title }))
      ),
    []
  );
  const [roundStarted, setRoundStarted] = useState(false);
  const [roundQuestions, setRoundQuestions] = useState(allQuestions.slice(0, 8));
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [picked, setPicked] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!roundStarted || finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [roundStarted, finished, timeLeft]);

  const startRapid = () => {
    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, 8);
    setRoundQuestions(shuffled);
    setQIdx(0);
    setScore(0);
    setStreak(0);
    setTimeLeft(60);
    setPicked(null);
    setFinished(false);
    setRoundStarted(true);
  };

  const handleAnswer = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    const cur = roundQuestions[qIdx];
    const ok = optIdx === cur.correctIndex;
    if (ok) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
    window.setTimeout(() => {
      if (qIdx + 1 >= roundQuestions.length) {
        setFinished(true);
        markObjective('interview-rapid', `done-${Date.now()}`, 1, ok ? (score + 1) * 10 : score * 10);
      } else {
        setQIdx((i) => i + 1);
        setPicked(null);
      }
    }, 650);
  };

  const curCard = cards[cardIdx];
  const curQ = roundQuestions[qIdx];

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] p-0.5">
        <button
          onClick={() => setSubTab('flashcards')}
          className={`rounded-full px-4 py-1.5 text-xs font-medium ${
            subTab === 'flashcards' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
          }`}
        >
          Flashcards ({cards.length})
        </button>
        <button
          onClick={() => setSubTab('rapid')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium ${
            subTab === 'rapid' ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B]'
          }`}
        >
          <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
          Rapid-Fire (60s)
        </button>
      </div>

      {subTab === 'flashcards' ? (
        <div className="space-y-4">
          <button
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[200px] rounded-2xl border border-[#0A0A0A] bg-white p-6 sm:p-8 text-left transition-colors hover:bg-[#F8F9FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A0A0A]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${curCard.id}-${flipped ? 'b' : 'f'}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between font-mono text-[10.5px] text-[#6B7280]">
                  <span>{curCard.topic}</span>
                  <span>{flipped ? 'ANSWER (click to flip back)' : 'QUESTION (click to reveal)'}</span>
                </div>
                <p
                  className={`leading-relaxed ${
                    flipped
                      ? 'text-sm sm:text-base text-[#0A0A0A]'
                      : 'font-display text-lg sm:text-xl font-bold text-[#0A0A0A]'
                  }`}
                >
                  {flipped ? curCard.back : curCard.front}
                </p>
              </motion.div>
            </AnimatePresence>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setCardIdx((i) => (i - 1 + cards.length) % cards.length);
                  setFlipped(false);
                }}
                className="btn-pill-soft py-1.5 px-3.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Prev
              </button>
              <button
                onClick={() => {
                  setCardIdx((i) => (i + 1) % cards.length);
                  setFlipped(false);
                }}
                className="btn-pill-primary py-1.5 px-4 text-xs"
              >
                Next <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs text-[#52525B]">
              <button
                onClick={() => {
                  setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className="btn-pill-soft py-1 px-3 text-[11px]"
              >
                <Shuffle className="h-3 w-3" strokeWidth={1.5} /> Shuffle
              </button>
              <span>
                {cardIdx + 1} / {cards.length}
              </span>
            </div>
          </div>
        </div>
      ) : !roundStarted ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8F9FA] p-8 text-center space-y-4">
          <h3 className="font-display text-xl font-bold text-[#0A0A0A]">
            60-Second Rapid-Fire Round
          </h3>
          <p className="text-sm text-[#52525B] max-w-md mx-auto">
            8 randomized OS interview questions. Instant feedback, streak counter, and +10 XP per right answer.
          </p>
          <button onClick={startRapid} className="btn-pill-primary px-6 py-2.5 text-sm">
            Start Rapid-Fire
          </button>
        </div>
      ) : finished ? (
        <div className="rounded-2xl border border-[#0A0A0A] bg-[#0A0A0A] p-8 text-center text-white space-y-4">
          <div className="font-mono text-xs uppercase tracking-wider text-white/60">Round Complete</div>
          <div className="font-display text-3xl font-bold">
            {score} / {roundQuestions.length}
          </div>
          <p className="text-sm text-white/75">
            {timeLeft === 0 ? 'Time expired!' : `Finished with ${timeLeft}s left.`} Earned +{score * 10} XP.
          </p>
          <button
            onClick={startRapid}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0A0A0A]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} /> Play Again
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-[#52525B]">
              Q{qIdx + 1}/{roundQuestions.length} · {curQ.topicLabel}
            </span>
            <div className="flex items-center gap-3">
              {streak > 1 && <span className="text-[#10B981] font-semibold">Streak {streak}</span>}
              <span className={`rounded-full px-2.5 py-0.5 font-bold ${timeLeft <= 10 ? 'bg-[#EF4444] text-white' : 'bg-[#F8F9FA] border border-[#E5E7EB] text-[#0A0A0A]'}`}>
                {timeLeft}s
              </span>
            </div>
          </div>

          <p className="font-display text-base sm:text-lg font-semibold text-[#0A0A0A]">
            {curQ.question}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {curQ.options.map((opt, oi) => {
              const isChosen = picked === oi;
              const isRight = oi === curQ.correctIndex;
              let cls = 'border-[#E5E7EB] bg-white text-[#0A0A0A] hover:border-[#0A0A0A]';
              if (picked !== null) {
                if (isRight) cls = 'border-[#10B981] bg-[#10B981]/10 text-[#065F46] font-medium';
                else if (isChosen) cls = 'border-[#EF4444] bg-[#EF4444]/10 text-[#991B1B]';
                else cls = 'border-[#E5E7EB] bg-[#F8F9FA] text-[#9CA3AF]';
              }
              return (
                <button
                  key={opt}
                  onClick={() => handleAnswer(oi)}
                  disabled={picked !== null}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-xs ${cls}`}
                >
                  <span>{opt}</span>
                  {picked !== null && isRight && <CheckCircle2 className="h-4 w-4 text-[#10B981]" strokeWidth={2} />}
                  {picked !== null && isChosen && !isRight && <XCircle className="h-4 w-4 text-[#EF4444]" strokeWidth={2} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
