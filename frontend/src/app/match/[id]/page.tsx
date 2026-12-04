"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, Deck, fetchDeck, fetchDeckCards } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

interface MatchTile {
  uid: string;
  cardId: number;
  side: "front" | "back";
  text: string;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const MAX_PAIRS = 6;

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [matchedIds, setMatchedIds] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<MatchTile[]>([]);
  const [wrongUids, setWrongUids] = useState<Set<string>>(new Set());

  const [elapsedMs, setElapsedMs] = useState(0);
  const [penaltyMs, setPenaltyMs] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [bestTimeMs, setBestTimeMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const startNewRound = useCallback((cardsSource: Card[]) => {
    const chosen = shuffle(cardsSource).slice(0, Math.min(MAX_PAIRS, cardsSource.length));
    const generated: MatchTile[] = [];
    chosen.forEach((c) => {
      generated.push({ uid: `f-${c.id}`, cardId: c.id, side: "front", text: c.front });
      generated.push({ uid: `b-${c.id}`, cardId: c.id, side: "back", text: c.back });
    });

    setTiles(shuffle(generated));
    setMatchedIds(new Set());
    setSelected([]);
    setWrongUids(new Set());
    setElapsedMs(0);
    setPenaltyMs(0);
    setMistakes(0);
    setIsWon(false);
    setIsRunning(chosen.length >= 2);
  }, []);

  useEffect(() => {
    const savedBest = window.localStorage.getItem(`match_best_${id}`);
    if (savedBest) {
      const parsed = Number(savedBest);
      if (!Number.isNaN(parsed)) setBestTimeMs(parsed);
    }

    Promise.all([fetchDeck(id), fetchDeckCards(id)])
      .then(([deckData, cardsData]) => {
        setDeck(deckData);
        setAllCards(cardsData);
        if (cardsData.length >= 2) {
          startNewRound(cardsData);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, startNewRound]);

  useEffect(() => {
    if (!isRunning) return;
    const startedAt = Date.now() - elapsedMs;
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => clearInterval(interval);
  }, [isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalTimeMs = elapsedMs + penaltyMs;
  const formatTime = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

  const handleTileClick = (tile: MatchTile) => {
    if (isWon || matchedIds.has(tile.cardId) || wrongUids.size > 0) return;

    if (selected.length === 1 && selected[0].uid === tile.uid) {
      setSelected([]);
      return;
    }

    const nextSelected = [...selected, tile];
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      const [first, second] = nextSelected;
      if (first.cardId === second.cardId && first.side !== second.side) {
        const nextMatched = new Set(matchedIds);
        nextMatched.add(first.cardId);
        setMatchedIds(nextMatched);
        setSelected([]);

        const totalPairs = tiles.length / 2;
        if (nextMatched.size === totalPairs) {
          setIsRunning(false);
          setIsWon(true);
          const finalScore = elapsedMs + penaltyMs;
          if (bestTimeMs === null || finalScore < bestTimeMs) {
            setBestTimeMs(finalScore);
            window.localStorage.setItem(`match_best_${id}`, String(finalScore));
          }
        }
      } else {
        setMistakes((prev) => prev + 1);
        setPenaltyMs((prev) => prev + 1000);
        setWrongUids(new Set([first.uid, second.uid]));
        setTimeout(() => {
          setWrongUids(new Set());
          setSelected([]);
        }, 450);
      }
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("match.loading")}</div>;
  }

  if (allCards.length < 2) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <p className="font-medium">{t("match.minCards")}</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href={`/decks/${id}`}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {t("study.addCards")}
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              {t("nav.home")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            {t("nav.backToDecks")}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {t("match.title", { title: deck?.title || "" })}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {bestTimeMs !== null && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              {t("match.best", { time: formatTime(bestTimeMs) })}
            </div>
          )}
          <div className="rounded-xl bg-slate-900 px-4 py-1.5 font-mono text-lg font-bold text-white shadow-sm">
            {formatTime(totalTimeMs)}
          </div>
        </div>
      </div>

      {isWon ? (
        <div className="animate-scale-in mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-md">
          <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            {t("match.bravo")}
          </span>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">
            {t("match.allMatched")}
          </h2>
          <p className="mt-4 font-mono text-5xl font-extrabold text-emerald-600">
            {formatTime(totalTimeMs)}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {mistakes === 0
              ? t("match.noMistakes")
              : t("match.mistakes", { count: mistakes })}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={() => startNewRound(allCards)}
              className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-700"
            >
              {t("match.playAgain")}
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 px-6 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("nav.dashboard")}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-4 text-xs text-slate-500">{t("match.instructions")}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {tiles.map((tile) => {
              const isMatched = matchedIds.has(tile.cardId);
              const isSelected = selected.some((s) => s.uid === tile.uid);
              const isWrong = wrongUids.has(tile.uid);

              if (isMatched) {
                return (
                  <div
                    key={tile.uid}
                    className="min-h-[115px] scale-95 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/30 opacity-25 transition-all duration-300"
                  />
                );
              }

              let tileClass =
                "border-slate-200 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md";
              if (isWrong) {
                tileClass = "animate-shake border-rose-500 bg-rose-50 text-rose-900";
              } else if (isSelected) {
                tileClass =
                  "border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-200 -translate-y-0.5 shadow-md";
              }

              return (
                <button
                  key={tile.uid}
                  onClick={() => handleTileClick(tile)}
                  className={`flex min-h-[115px] flex-col items-center justify-center rounded-2xl border p-4 text-center text-sm font-medium transition-all duration-200 ${tileClass}`}
                >
                  <span className="whitespace-pre-wrap break-words">{tile.text}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
