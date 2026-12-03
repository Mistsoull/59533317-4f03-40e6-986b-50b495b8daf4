import { useEffect, useRef, useState } from 'react';
import { kitchenAudio } from '../../domain/audio';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

const MEMORY_EMOJIS = ['🍕', '🍩', '🍓', '☕', '🍔', '🍗'] as const;
const BEST_MEMORY_KEY = 'cozy_arcade_best_memory_moves_v1';
const BEST_REFLEX_KEY = 'cozy_arcade_best_reflex_score_v1';

interface CardItem {
  id: number;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

function createShuffledDeck(): CardItem[] {
  const pool = [...MEMORY_EMOJIS, ...MEMORY_EMOJIS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.map((emoji, idx) => ({
    id: idx,
    emoji,
    flipped: false,
    matched: false,
  }));
}

function readNum(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function MemoryMatchGame({ lang }: { lang: 'tr' | 'de' }) {
  const [deck, setDeck] = useState<CardItem[]>(() => createShuffledDeck());
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState<number | null>(() => readNum(BEST_MEMORY_KEY));
  const [won, setWon] = useState(false);
  const lockRef = useRef(false);

  const handleRestart = () => {
    kitchenAudio.playTap();
    lockRef.current = false;
    setDeck(createShuffledDeck());
    setPicked([]);
    setMoves(0);
    setWon(false);
  };

  const handlePick = (idx: number) => {
    if (lockRef.current || won) return;
    const card = deck[idx];
    if (!card || card.flipped || card.matched) return;
    kitchenAudio.playTap();

    const nextDeck = deck.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextPicked = [...picked, idx];
    setDeck(nextDeck);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextPicked;
      if (nextDeck[a].emoji === nextDeck[b].emoji) {
        kitchenAudio.playSuccess();
        const matchedDeck = nextDeck.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c,
        );
        setDeck(matchedDeck);
        setPicked([]);
        if (matchedDeck.every((c) => c.matched)) {
          setWon(true);
          if (bestMoves === null || nextMoves < bestMoves) {
            setBestMoves(nextMoves);
            try {
              localStorage.setItem(BEST_MEMORY_KEY, String(nextMoves));
            } catch {
              // ignore
            }
          }
        }
      } else {
        lockRef.current = true;
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)),
          );
          setPicked([]);
          lockRef.current = false;
        }, 620);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="ui-card-muted rounded-full px-3 py-1">
          {lang === 'de' ? `Züge: ${moves}` : `Hamle: ${moves}`}
        </span>
        {bestMoves !== null && (
          <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200">
            🏆 {lang === 'de' ? `Rekord: ${bestMoves}` : `Rekor: ${bestMoves}`}
          </span>
        )}
        <button
          type="button"
          onClick={handleRestart}
          className="rounded-full bg-violet-600 px-3 py-1 text-white shadow-sm transition active:scale-95"
        >
          🔄 {lang === 'de' ? 'Neu' : 'Yenile'}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {deck.map((card, idx) => {
          const visible = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handlePick(idx)}
              className={`flex h-14 items-center justify-center rounded-2xl text-2xl font-bold transition active:scale-95 ${
                card.matched
                  ? 'bg-emerald-100 ring-2 ring-emerald-400 dark:bg-emerald-900/40'
                  : visible
                    ? 'bg-white shadow-inner ring-2 ring-violet-400 dark:bg-stone-800'
                    : 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md hover:brightness-105'
              }`}
            >
              {visible ? card.emoji : '❓'}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="rounded-2xl bg-emerald-500/15 px-3 py-2 text-center text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
          🎉{' '}
          {lang === 'de'
            ? `Geschafft in ${moves} Zügen!`
            : `Tebrikler! ${moves} hamlede tüm çiftleri buldun!`}
        </div>
      )}
    </div>
  );
}

function StarReflexGame({ lang }: { lang: 'tr' | 'de' }) {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [score, setScore] = useState(0);
  const [activeCell, setActiveCell] = useState<number>(4);
  const [bestScore, setBestScore] = useState<number | null>(() => readNum(BEST_REFLEX_KEY));

  useEffect(() => {
    if (!running) return;
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          kitchenAudio.playSuccess();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    const hop = window.setInterval(() => {
      setActiveCell((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (next + 1) % 9;
        return next;
      });
    }, 820);
    return () => {
      window.clearInterval(countdown);
      window.clearInterval(hop);
    };
  }, [running]);

  useEffect(() => {
    if (!running && timeLeft === 0 && score > 0) {
      if (bestScore === null || score > bestScore) {
        setBestScore(score);
        try {
          localStorage.setItem(BEST_REFLEX_KEY, String(score));
        } catch {
          // ignore
        }
      }
    }
  }, [running, timeLeft, score, bestScore]);

  const start = () => {
    kitchenAudio.playTap();
    setScore(0);
    setTimeLeft(15);
    setActiveCell(Math.floor(Math.random() * 9));
    setRunning(true);
  };

  const handleHit = (cell: number) => {
    if (!running) return;
    if (cell === activeCell) {
      kitchenAudio.playSuccess();
      setScore((s) => s + 1);
      setActiveCell((prev) => (prev + 1 + Math.floor(Math.random() * 7)) % 9);
    } else {
      kitchenAudio.playTap();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="ui-card-muted rounded-full px-3 py-1">⏱️ {timeLeft}s</span>
        <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
          ⭐ {score}
        </span>
        {bestScore !== null && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
            🏆 {bestScore}
          </span>
        )}
        <button
          type="button"
          onClick={start}
          className="rounded-full bg-sky-600 px-3 py-1 text-white shadow-sm transition active:scale-95"
        >
          {running
            ? lang === 'de'
              ? 'Neustart'
              : 'Yeniden'
            : lang === 'de'
              ? '▶ Start'
              : '▶ Başla'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, idx) => {
          const isStar = running && idx === activeCell;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleHit(idx)}
              className={`flex h-14 items-center justify-center rounded-2xl text-2xl transition active:scale-90 ${
                isStar
                  ? 'bg-amber-400 shadow-lg ring-2 ring-amber-200'
                  : 'ui-surface hover:brightness-95'
              }`}
            >
              {isStar ? '⭐' : '·'}
            </button>
          );
        })}
      </div>

      {!running && timeLeft === 0 && (
        <div className="rounded-2xl bg-sky-500/15 px-3 py-2 text-center text-xs font-extrabold text-sky-700 dark:text-sky-300">
          🎉{' '}
          {lang === 'de'
            ? `Super! Du hast ${score} Sterne gefangen!`
            : `Harika! 15 saniyede ${score} yıldız yakaladın!`}
        </div>
      )}
    </div>
  );
}

export function ArcadeMiniGameModal() {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activeArcadeGame = useGameStore((s) => s.activeArcadeGame);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const lang = useLanguageStore((s) => s.lang);

  const open = activeOverlay === 'arcade_game';
  const isMemory = activeArcadeGame === 'memory';

  return (
    <ModalDialog
      open={open}
      compact
      icon={isMemory ? '🧠' : '⭐'}
      title={
        isMemory
          ? lang === 'de'
            ? 'Memory-Spiel'
            : 'Hafıza Eşleştirme'
          : lang === 'de'
            ? 'Sterne Fangen'
            : 'Yıldız Yakala'
      }
      subtitle={
        lang === 'de'
          ? 'Mall-Spielhalle — 2. Etage'
          : 'AVM Oyun & Arcade Salonu — 2. Kat'
      }
      onClose={() => setActiveOverlay(null)}
    >
      {isMemory ? <MemoryMatchGame lang={lang} /> : <StarReflexGame lang={lang} />}
    </ModalDialog>
  );
}
