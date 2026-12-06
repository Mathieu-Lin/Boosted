"use client";

import { use, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Card, fetchDueCards, fetchDeckCards, submitReview } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

function shuffleCards(items: Card[]): Card[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isLongText(text: string): boolean {
  return text.length > 110 || text.includes("\n");
}

export default function StudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [cards, setCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [emptyDeck, setEmptyDeck] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const ratings: { value: 1 | 2 | 3 | 4; label: string; keyHint: string; color: string }[] = [
    { value: 1, label: t("study.rateAgain"), keyHint: "1", color: "bg-rose-600 hover:bg-rose-700" },
    { value: 2, label: t("study.rateHard"), keyHint: "2", color: "bg-amber-600 hover:bg-amber-700" },
    { value: 3, label: t("study.rateGood"), keyHint: "3", color: "bg-emerald-600 hover:bg-emerald-700" },
    { value: 4, label: t("study.rateEasy"), keyHint: "4", color: "bg-sky-600 hover:bg-sky-700" },
  ];

  const loadDueSession = useCallback(() => {
    setLoading(true);
    setIsPracticeMode(false);
    setEmptyDeck(false);
    setCurrentIndex(0);
    setIsFlipped(false);

    fetchDueCards(id)
      .then((due) => setCards(shuffleCards(due)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const startPracticeSession = async () => {
    setLoading(true);
    setIsPracticeMode(true);
    setEmptyDeck(false);
    setCurrentIndex(0);
    setIsFlipped(false);

    try {
      const allCards = await fetchDeckCards(id);
      if (allCards.length === 0) {
        setEmptyDeck(true);
        setCards([]);
      } else {
        setCards(shuffleCards(allCards));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDueSession();
  }, [loadDueSession]);

  const currentCard = cards[currentIndex];
  const isFinished = !loading && currentIndex >= cards.length;

  const handleRate = useCallback(
    async (rating: 1 | 2 | 3 | 4) => {
      if (!currentCard || submitting) return;
      setSubmitting(true);
      try {
        if (!isPracticeMode) {
          await submitReview(currentCard.id, rating);
        }
        setIsFlipped(false);
        setCurrentIndex((prev) => prev + 1);
      } catch (err) {
        console.error(err);
      } finally {
        setSubmitting(false);
      }
    },
    [currentCard, submitting, isPracticeMode]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isFinished || loading) return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (isFlipped && ["1", "2", "3", "4"].includes(e.key)) {
        handleRate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFlipped, isFinished, loading, handleRate]);

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("study.loading")}</div>;
  }

  const frontIsLong = currentCard ? isLongText(currentCard.front) : false;
  const backIsLong = currentCard ? isLongText(currentCard.back) : false;

  return (
    <main className="mx-auto flex min-h-[82vh] max-w-2xl flex-col justify-between gap-6 px-4 py-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm font-medium text-slate-600 transition hover:text-slate-900">
          {t("nav.backToDecks")}
        </Link>
        {!isFinished && (
          <div className="flex items-center gap-3">
            {isPracticeMode && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                {t("study.practiceBadge")}
              </span>
            )}
            <span className="text-sm font-medium text-slate-500">
              {t("study.cardProgress", { current: currentIndex + 1, total: cards.length })}
            </span>
          </div>
        )}
      </div>

      {/* Main Content */}
      {isFinished ? (
        <div className="animate-scale-in my-auto rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-md">
          <h2 className="text-2xl font-bold text-slate-900">
            {emptyDeck ? t("study.emptyTitle") : t("study.doneTitle")}
          </h2>
          <p className="mt-2 text-slate-600">
            {emptyDeck ? t("study.emptyDesc") : t("study.doneDesc")}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {emptyDeck ? (
              <Link
                href={`/decks/${id}`}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                {t("study.addCards")}
              </Link>
            ) : (
              <button
                onClick={startPracticeSession}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                {t("study.practiceAll")}
              </button>
            )}
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {t("study.backDashboard")}
            </Link>
          </div>
        </div>
      ) : (
        <div key={currentCard.id} className="animate-glide-in my-auto w-full py-2">
          {/* 3D Perspective Flip Card (CSS Grid auto-sizing, no overflow, no mirror bleed) */}
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            className="perspective-1000 w-full cursor-pointer select-none"
          >
            <div
              className={`preserve-3d grid w-full ${
                isFlipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front Face */}
              <div
                className={`backface-hidden col-start-1 row-start-1 flex min-h-[300px] w-full flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 transition-[border-color,opacity] duration-200 hover:border-indigo-300 sm:p-8 [transform:rotateY(0deg)] ${
                  isFlipped ? "pointer-events-none opacity-0" : "opacity-100"
                }`}
              >
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  {t("study.question")}
                </span>

                <div className="my-5 max-h-[50vh] w-full overflow-y-auto px-1">
                  <p
                    className={`whitespace-pre-wrap break-words font-semibold text-slate-900 ${
                      frontIsLong
                        ? "text-left text-base leading-relaxed sm:text-lg"
                        : "text-center text-xl leading-snug sm:text-2xl"
                    }`}
                  >
                    {currentCard.front}
                  </p>
                </div>

                <span className="text-xs text-slate-400">
                  {t("study.flipHint")}
                </span>
              </div>

              {/* Back Face */}
              <div
                className={`backface-hidden rotate-y-180 col-start-1 row-start-1 flex min-h-[300px] w-full flex-col items-center justify-between rounded-2xl border border-indigo-200 bg-white p-6 shadow-lg shadow-indigo-100/60 transition-[border-color,opacity] duration-200 sm:p-8 ${
                  isFlipped ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              >
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  {t("study.answer")}
                </span>

                <div className="my-5 max-h-[50vh] w-full overflow-y-auto px-1">
                  <p
                    className={`whitespace-pre-wrap break-words font-medium text-slate-800 ${
                      backIsLong
                        ? "text-left text-base leading-relaxed sm:text-lg"
                        : "text-center text-xl font-semibold leading-snug text-slate-900 sm:text-2xl"
                    }`}
                  >
                    {currentCard.back}
                  </p>
                </div>

                <span className="text-xs text-slate-400">
                  {t("study.flipHint")}
                </span>
              </div>
            </div>
          </div>

          {/* Rating Controls */}
          <div className="mt-6 min-h-[56px]">
            {!isFlipped ? (
              <button
                onClick={() => setIsFlipped(true)}
                className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {t("study.showAnswer")}
              </button>
            ) : (
              <div className="animate-fade-slide-up grid grid-cols-4 gap-2 sm:gap-3">
                {ratings.map((r) => (
                  <button
                    key={r.value}
                    disabled={submitting}
                    onClick={() => handleRate(r.value)}
                    className={`flex flex-col items-center rounded-xl py-2.5 text-white shadow-xs transition hover:-translate-y-0.5 disabled:opacity-50 ${r.color}`}
                  >
                    <span className="text-sm font-semibold">{r.label}</span>
                    <span className="text-[11px] opacity-80">
                      {t("study.keyHint", { key: r.keyHint })}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Smooth Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out"
          style={{
            width: `${cards.length ? (Math.min(currentIndex, cards.length) / cards.length) * 100 : 100}%`,
          }}
        />
      </div>
    </main>
  );
}
