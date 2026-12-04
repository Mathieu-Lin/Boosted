"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QuizQuestion, fetchQuiz } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQuiz = useCallback(() => {
    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    setSelectedChoice(null);
    setScore(0);

    fetchQuiz(id, 10)
      .then(setQuestions)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("quiz.loading")}</div>;
  }

  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <p className="font-medium">{error}</p>
          <Link href="/" className="mt-4 inline-block text-sm underline">
            {t("nav.backToDecks")}
          </Link>
        </div>
      </main>
    );
  }

  const isFinished = currentIndex >= questions.length;
  const currentQuestion = questions[currentIndex];
  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  const handleSelect = (choice: string) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choice);
    if (choice === currentQuestion.correct_answer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    setSelectedChoice(null);
    setCurrentIndex((prev) => prev + 1);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          {t("quiz.quit")}
        </Link>
        <span className="text-sm font-semibold text-indigo-600">
          {t("quiz.score", { score, total: questions.length })}
        </span>
      </div>

      {isFinished ? (
        <div className="animate-scale-in rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-md">
          <h2 className="text-2xl font-bold text-slate-900">{t("quiz.doneTitle")}</h2>
          <p className="mt-3 text-4xl font-extrabold text-indigo-600">
            {score} / {questions.length}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {t("write.accuracy", { pct: percentage })}
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <button
              onClick={loadQuiz}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-indigo-700"
            >
              {t("quiz.restart")}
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
          key={currentQuestion.card_id}
          className="animate-glide-in rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8"
        >
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t("quiz.questionProgress", { current: currentIndex + 1, total: questions.length })}
          </div>
          <h2 className="mb-6 text-xl font-semibold text-slate-900">
            {currentQuestion.question}
          </h2>

          <div className="space-y-3">
            {currentQuestion.choices.map((choice, idx) => {
              let buttonStyle =
                "border-slate-200 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50/40";

              if (selectedChoice !== null) {
                if (choice === currentQuestion.correct_answer) {
                  buttonStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 font-medium";
                } else if (choice === selectedChoice) {
                  buttonStyle = "animate-shake border-rose-500 bg-rose-50 text-rose-900";
                } else {
                  buttonStyle = "border-slate-200 bg-slate-50 text-slate-400 opacity-60";
                }
              }

              return (
                <button
                  key={idx}
                  disabled={selectedChoice !== null}
                  onClick={() => handleSelect(choice)}
                  className={`w-full rounded-xl border p-4 text-left text-sm transition-all duration-200 ${buttonStyle}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>

          {selectedChoice !== null && (
            <div className="animate-fade-slide-up mt-6 flex justify-end">
              <button
                onClick={handleNext}
                className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                {currentIndex + 1 === questions.length
                  ? t("quiz.seeResults")
                  : t("quiz.nextQuestion")}
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
