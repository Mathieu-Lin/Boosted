"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Card, Deck, fetchDeck, fetchDeckCards } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Preserves Japanese dakuten/handakuten (が, ぱ) & Chinese characters while normalizing Latin accents and full-width spaces
function normalizeAnswer(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\u3000/g, " ")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .replace(/\s+/g, " ");
}

export default function WritePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [queue, setQueue] = useState<Card[]>([]);
  const [missedCards, setMissedCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [correctCount, setCorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const inputRef = useRef<HTMLInputElement>(null);

  const startSession = useCallback((cardsSource: Card[]) => {
    setQueue(shuffle(cardsSource));
    setMissedCards([]);
    setCurrentIndex(0);
    setInput("");
    setStatus("idle");
    setCorrectCount(0);
  }, []);

  useEffect(() => {
    Promise.all([fetchDeck(id), fetchDeckCards(id)])
      .then(([deckData, cardsData]) => {
        setDeck(deckData);
        setAllCards(cardsData);
        startSession(cardsData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, startSession]);

  useEffect(() => {
    if (status === "idle") {
      inputRef.current?.focus();
    }
  }, [currentIndex, status]);

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("write.loading")}</div>;
  }

  if (allCards.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="text-slate-600">{t("write.empty")}</p>
        <Link
          href={`/decks/${id}`}
          className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white"
        >
          {t("study.addCards")}
        </Link>
      </main>
    );
  }

  const isFinished = currentIndex >= queue.length;
  const currentCard = queue[currentIndex];
  const pct = queue.length > 0 ? Math.round((correctCount / queue.length) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || status !== "idle" || !input.trim()) return;

    const isRight = normalizeAnswer(input) === normalizeAnswer(currentCard.back);
    if (isRight) {
      setStatus("correct");
      setCorrectCount((prev) => prev + 1);
    } else {
      setStatus("wrong");
      setMissedCards((prev) => [...prev, currentCard]);
    }
  };

  const handleNext = () => {
    setInput("");
    setStatus("idle");
    setCurrentIndex((prev) => prev + 1);
  };

  const handleOverrideCorrect = () => {
    if (!currentCard) return;
    setMissedCards((prev) => prev.filter((c) => c.id !== currentCard.id));
    setCorrectCount((prev) => prev + 1);
    handleNext();
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            {t("nav.backToDecks")}
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            {t("write.title", { title: deck?.title || "" })}
          </h1>
        </div>
        {!isFinished && (
          <span className="text-sm font-medium text-slate-500">
            {currentIndex + 1} / {queue.length}
          </span>
        )}
      </div>

      {isFinished ? (
        <div className="animate-scale-in rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-md">
          <h2 className="text-2xl font-bold text-slate-900">{t("write.doneTitle")}</h2>
          <p className="mt-3 text-4xl font-extrabold text-indigo-600">
            {correctCount} / {queue.length}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {t("write.accuracy", { pct })}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {missedCards.length > 0 && (
              <button
                onClick={() => startSession(missedCards)}
                className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-amber-700"
              >
                {t("write.reviewMistakes", { count: missedCards.length })}
              </button>
            )}
            <button
              onClick={() => startSession(allCards)}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-indigo-700"
            >
              {t("write.restartAll")}
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t("nav.home")}
            </Link>
          </div>
        </div>
      ) : (
        <div
          key={currentCard.id}
          className="animate-glide-in rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t("study.question")}
          </span>
          <h2 className="mt-2 mb-6 whitespace-pre-wrap text-2xl font-semibold text-slate-900">
            {currentCard.front}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              ref={inputRef}
              type="text"
              value={input}
              disabled={status !== "idle"}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("write.placeholder")}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-indigo-500 focus:outline-none disabled:bg-slate-50"
              autoComplete="off"
            />

            {status === "idle" && (
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-indigo-700"
                >
                  {t("write.check")}
                </button>
              </div>
            )}
          </form>

          {status === "correct" && (
            <div className="animate-fade-slide-up mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-800">{t("write.correct")}</p>
              <p className="mt-1 text-sm text-emerald-700">{currentCard.back}</p>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleNext}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {t("write.next")}
                </button>
              </div>
            </div>
          )}

          {status === "wrong" && (
            <div className="animate-shake mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-800">{t("write.expected")}</p>
              <p className="mt-1 whitespace-pre-wrap text-base font-medium text-slate-900">
                {currentCard.back}
              </p>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  onClick={handleOverrideCorrect}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("write.override")}
                </button>
                <button
                  onClick={handleNext}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  {t("write.continue")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
