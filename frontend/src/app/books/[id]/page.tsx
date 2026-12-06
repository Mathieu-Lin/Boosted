"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Book,
  Lesson,
  fetchBook,
  updateBook,
  fetchBookLessons,
  createLesson,
  updateLesson,
  deleteLesson,
  exportBackupData,
  importBackupData,
  triggerJsonDownload,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function BookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [book, setBook] = useState<Book | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Active view state
  const [activeTab, setActiveTab] = useState<"lesson" | "exercise">("lesson");
  const [practiceText, setPracticeText] = useState("");
  const [showSolution, setShowSolution] = useState(false);

  // Edit book form
  const [showEditBook, setShowEditBook] = useState(false);
  const [editBookTitle, setEditBookTitle] = useState("");
  const [editBookLang, setEditBookLang] = useState("");
  const [editBookCategory, setEditBookCategory] = useState("");
  const [editBookDesc, setEditBookDesc] = useState("");
  const [editBookColor, setEditBookColor] = useState("indigo");
  const [savingBook, setSavingBook] = useState(false);

  // Create lesson form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newPrompt, setNewPrompt] = useState("");
  const [newSolution, setNewSolution] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit lesson form
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editPrompt, setEditPrompt] = useState("");
  const [editSolution, setEditSolution] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const importLessonsRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([fetchBook(id), fetchBookLessons(id)])
      .then(([bookData, lessonsData]) => {
        setBook(bookData);
        setEditBookTitle(bookData.title || "");
        setEditBookLang(bookData.language || "");
        setEditBookCategory(bookData.category || "");
        setEditBookDesc(bookData.description || "");
        setEditBookColor(bookData.cover_color || "indigo");
        setLessons(lessonsData);
        if (lessonsData.length > 0) {
          setSelectedId(lessonsData[0].id);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const activeLesson = lessons.find((l) => l.id === selectedId) || null;

  const selectLesson = (lessonId: number) => {
    setSelectedId(lessonId);
    setActiveTab("lesson");
    setPracticeText("");
    setShowSolution(false);
    setIsEditing(false);
    setShowAddForm(false);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!book || !editBookTitle.trim() || savingBook) return;
    setSavingBook(true);
    try {
      const updated = await updateBook(book.id, {
        title: editBookTitle.trim(),
        language: editBookLang.trim() || null,
        category: editBookCategory.trim() || null,
        description: editBookDesc.trim() || null,
        cover_color: editBookColor,
      });
      setBook(updated);
      setShowEditBook(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingBook(false);
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    try {
      const created = await createLesson(id, {
        title: newTitle.trim(),
        content: newContent,
        exercise_prompt: newPrompt,
        exercise_solution: newSolution,
      });
      setLessons((prev) => [...prev, created]);
      setNewTitle("");
      setNewContent("");
      setNewPrompt("");
      setNewSolution("");
      setShowAddForm(false);
      selectLesson(created.id);
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const startEditing = () => {
    if (!activeLesson) return;
    setEditTitle(activeLesson.title);
    setEditContent(activeLesson.content);
    setEditPrompt(activeLesson.exercise_prompt);
    setEditSolution(activeLesson.exercise_solution);
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !editTitle.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const updated = await updateLesson(activeLesson.id, {
        title: editTitle.trim(),
        content: editContent,
        exercise_prompt: editPrompt,
        exercise_solution: editSolution,
      });
      setLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    try {
      const updated = await updateLesson(activeLesson.id, {
        completed: !activeLesson.completed,
      });
      setLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    } catch (err) {
      console.error(err);
    }
  };

  const showTransferMsg = (msg: string) => {
    setTransferMsg(msg);
    setTimeout(() => setTransferMsg((prev) => (prev === msg ? null : prev)), 4000);
  };

  const handleExportBook = async () => {
    if (!book) return;
    try {
      const data = await exportBackupData({ bookId: book.id });
      triggerJsonDownload(data, `book-${book.title}`);
      showTransferMsg(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.exportError"));
    }
  };

  const handleImportLessons = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !book) return;
    e.target.value = "";
    try {
      const parsed = JSON.parse(await file.text());
      const res = await importBackupData(parsed, { mode: "merge", targetBookId: book.id });
      const refreshed = await fetchBookLessons(id);
      setLessons(refreshed);
      if (refreshed.length > 0 && selectedId === null) {
        setSelectedId(refreshed[0].id);
      }
      showTransferMsg(t("transfer.lessonsImported", { count: res.lessons_imported ?? 0 }));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.importError"));
    }
  };

  const handleDeleteLesson = async () => {
    if (!activeLesson) return;
    if (!window.confirm(t("book.deleteLessonConfirm"))) return;
    try {
      await deleteLesson(activeLesson.id);
      const remaining = lessons.filter((l) => l.id !== activeLesson.id);
      setLessons(remaining);
      setSelectedId(remaining.length > 0 ? remaining[0].id : null);
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("book.loading")}</div>;
  }

  if (!book) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-rose-600">{t("book.notFound")}</p>
        <Link href="/books" className="mt-4 inline-block text-sm underline">
          {t("nav.backToBooks")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link href="/books" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            {t("nav.backToBooks")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{book.title}</h1>
            {book.language && (
              <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                {book.language}
              </span>
            )}
          </div>
          {book.description && <p className="mt-1 text-sm text-slate-600">{book.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportBook}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            ↓ {t("transfer.exportBook")}
          </button>
          <input
            ref={importLessonsRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportLessons}
            className="hidden"
          />
          <button
            onClick={() => importLessonsRef.current?.click()}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            ↑ {t("transfer.importLessons")}
          </button>
          <button
            onClick={() => setShowEditBook((prev) => !prev)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {showEditBook ? t("dashboard.closeForm") : t("book.editBook")}
          </button>
          <button
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setIsEditing(false);
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-700"
          >
            {showAddForm ? t("dashboard.closeForm") : t("book.newLessonBtn")}
          </button>
        </div>
      </div>

      {transferMsg && (
        <div className="animate-fade-slide-up mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-900">
          {transferMsg}
        </div>
      )}

      {showEditBook && (
        <form
          onSubmit={handleSaveBook}
          className="animate-scale-in mb-6 rounded-2xl border border-indigo-200 bg-white p-5 shadow-md"
        >
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
            {t("book.editBookTitle")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={editBookTitle}
              onChange={(e) => setEditBookTitle(e.target.value)}
              placeholder={t("books.bookTitlePlaceholder")}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
            <input
              type="text"
              value={editBookLang}
              onChange={(e) => setEditBookLang(e.target.value)}
              placeholder={t("books.languagePlaceholder")}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={editBookCategory}
              onChange={(e) => setEditBookCategory(e.target.value)}
              placeholder={t("books.categoryPlaceholder")}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={editBookDesc}
              onChange={(e) => setEditBookDesc(e.target.value)}
              placeholder={t("books.descPlaceholder")}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {["indigo", "rose", "emerald", "amber", "sky", "slate"].map((colorKey) => {
                const dotMap: Record<string, string> = {
                  indigo: "bg-indigo-500",
                  rose: "bg-rose-500",
                  emerald: "bg-emerald-500",
                  amber: "bg-amber-500",
                  sky: "bg-sky-500",
                  slate: "bg-slate-700",
                };
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setEditBookColor(colorKey)}
                    className={`h-5 w-5 rounded-full transition ${dotMap[colorKey]} ${
                      editBookColor === colorKey
                        ? "scale-110 ring-2 ring-slate-900 ring-offset-2"
                        : "opacity-60 hover:opacity-100"
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowEditBook(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("dashboard.cancel")}
              </button>
              <button
                type="submit"
                disabled={savingBook}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingBook ? t("deck.saving") : t("deck.save")}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar: Lessons Table of Contents */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t("book.lessonsSidebar", { count: lessons.length })}
          </h2>

          {lessons.length === 0 ? (
            <p className="text-xs text-slate-400">{t("book.noLessons")}</p>
          ) : (
            <nav className="space-y-1.5">
              {lessons.map((lesson, idx) => {
                const isActive = lesson.id === selectedId && !showAddForm;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => selectLesson(lesson.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-200 ${
                      isActive
                        ? "bg-indigo-50 font-semibold text-indigo-700 shadow-2xs"
                        : "text-slate-700 hover:translate-x-0.5 hover:bg-slate-100"
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5 text-xs text-slate-400">{idx + 1}.</span>
                      {lesson.title}
                    </span>
                    {lesson.completed && (
                      <span className="shrink-0 text-xs font-bold text-emerald-600">✓</span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </aside>

        {/* Main Reader / Editor Area */}
        <section>
          {showAddForm ? (
            <form
              onSubmit={handleCreateLesson}
              className="animate-scale-in space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-md"
            >
              <h2 className="text-lg font-bold text-slate-900">{t("book.addLessonTitle")}</h2>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("book.lessonTitleLabel")}
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={t("book.lessonTitlePlaceholder")}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("book.lessonContentLabel")}
                </label>
                <textarea
                  rows={6}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={t("book.lessonContentPlaceholder")}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t("book.exercisePromptLabel")}
                  </label>
                  <textarea
                    rows={4}
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    placeholder={t("book.exercisePromptPlaceholder")}
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t("book.exerciseSolutionLabel")}
                  </label>
                  <textarea
                    rows={4}
                    value={newSolution}
                    onChange={(e) => setNewSolution(e.target.value)}
                    placeholder={t("book.exerciseSolutionPlaceholder")}
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("dashboard.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {creating ? t("deck.saving") : t("book.createLessonBtn")}
                </button>
              </div>
            </form>
          ) : !activeLesson ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-12 text-center text-sm text-slate-500">
              {t("book.noLessons")}
            </div>
          ) : isEditing ? (
            <form
              onSubmit={handleSaveEdit}
              className="animate-scale-in space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-md"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("book.lessonTitleLabel")}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t("book.lessonContentLabel")}
                </label>
                <textarea
                  rows={6}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t("book.exercisePromptLabel")}
                  </label>
                  <textarea
                    rows={4}
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t("book.exerciseSolutionLabel")}
                  </label>
                  <textarea
                    rows={4}
                    value={editSolution}
                    onChange={(e) => setEditSolution(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("dashboard.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {savingEdit ? t("deck.saving") : t("deck.save")}
                </button>
              </div>
            </form>
          ) : (
            <div
              key={activeLesson.id}
              className="animate-glide-in rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8"
            >
              {/* Lesson Header + Actions */}
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <h2 className="text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleToggleComplete}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      activeLesson.completed
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {activeLesson.completed ? t("book.completedBadge") : t("book.markCompleted")}
                  </button>
                  <button
                    onClick={startEditing}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    {t("book.editLesson")}
                  </button>
                  <button
                    onClick={handleDeleteLesson}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    {t("book.deleteLesson")}
                  </button>
                </div>
              </div>

              {/* Sliding Tabs: Lesson / Exercise */}
              <div className="mb-6 inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab("lesson")}
                  className={`rounded-lg px-4 py-2 transition-all duration-200 ${
                    activeTab === "lesson"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("book.lessonTab")}
                </button>
                <button
                  onClick={() => setActiveTab("exercise")}
                  className={`rounded-lg px-4 py-2 transition-all duration-200 ${
                    activeTab === "exercise"
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("book.exerciseTab")}
                </button>
              </div>

              {/* Tab Body */}
              {activeTab === "lesson" ? (
                <div className="animate-fade-slide-up">
                  {activeLesson.content ? (
                    <div className="whitespace-pre-wrap rounded-xl bg-slate-50/80 p-5 text-base leading-relaxed text-slate-800">
                      {activeLesson.content}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">{t("book.noContent")}</p>
                  )}
                </div>
              ) : (
                <div className="animate-fade-slide-up space-y-5">
                  {activeLesson.exercise_prompt ? (
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5">
                      <p className="whitespace-pre-wrap text-base font-medium leading-relaxed text-slate-900">
                        {activeLesson.exercise_prompt}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">{t("book.noExercise")}</p>
                  )}

                  {/* Interactive Scratchpad */}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {t("book.yourAttemptLabel")}
                    </label>
                    <textarea
                      rows={4}
                      value={practiceText}
                      onChange={(e) => setPracticeText(e.target.value)}
                      placeholder={t("book.yourAttemptPlaceholder")}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Revealable Solution */}
                  {activeLesson.exercise_solution && (
                    <div>
                      <button
                        onClick={() => setShowSolution((prev) => !prev)}
                        className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
                      >
                        {showSolution ? t("book.hideSolution") : t("book.showSolution")}
                      </button>

                      {showSolution && (
                        <div className="animate-fade-slide-up mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                            {t("book.solutionTitle")}
                          </span>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-emerald-950">
                            {activeLesson.exercise_solution}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
