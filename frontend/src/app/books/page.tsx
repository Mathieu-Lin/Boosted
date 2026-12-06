"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Book, fetchBooks, createBook, deleteBook, exportBackupData, importBackupData, triggerJsonDownload } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const COVER_STYLES: Record<string, string> = {
  indigo: "from-indigo-600 to-violet-600",
  rose: "from-rose-500 to-pink-600",
  emerald: "from-emerald-500 to-teal-600",
  amber: "from-amber-500 to-orange-500",
  sky: "from-sky-500 to-blue-600",
  slate: "from-slate-700 to-slate-900",
};

const COVER_DOTS: Record<string, string> = {
  indigo: "bg-indigo-500",
  rose: "bg-rose-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  sky: "bg-sky-500",
  slate: "bg-slate-700",
};

export default function BooksPage() {
  const { t } = useI18n();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedLang, setSelectedLang] = useState("");

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [coverColor, setCoverColor] = useState("indigo");
  const [creating, setCreating] = useState(false);
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const importBooksRef = useRef<HTMLInputElement>(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchBooks({ q: search || undefined, language: selectedLang || undefined });
      setBooks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedLang]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBooks();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadBooks]);

  useEffect(() => {
    const onImported = () => loadBooks();
    window.addEventListener("boosted:data-imported", onImported);
    return () => window.removeEventListener("boosted:data-imported", onImported);
  }, [loadBooks]);

  const languages = useMemo(() => {
    const set = new Set<string>();
    books.forEach((b) => {
      if (b.language) set.add(b.language);
    });
    return Array.from(set).sort();
  }, [books]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    try {
      await createBook({
        title: title.trim(),
        language: language.trim() || undefined,
        category: category.trim() || undefined,
        description: description.trim() || undefined,
        cover_color: coverColor,
      });
      setTitle("");
      setLanguage("");
      setCategory("");
      setDescription("");
      setShowForm(false);
      await loadBooks();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const showTransferMsg = (msg: string) => {
    setTransferMsg(msg);
    setTimeout(() => setTransferMsg((prev) => (prev === msg ? null : prev)), 4000);
  };

  const handleExportAllBooks = async () => {
    try {
      const data = await exportBackupData({
        booksOnly: true,
        language: selectedLang || undefined,
      });
      triggerJsonDownload(data, selectedLang ? `books-${selectedLang}` : "books");
      showTransferMsg(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.exportError"));
    }
  };

  const handleExportBook = async (book: Book) => {
    try {
      const data = await exportBackupData({ bookId: book.id });
      triggerJsonDownload(data, `book-${book.title}`);
      showTransferMsg(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.exportError"));
    }
  };

  const handleImportBooks = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const parsed = JSON.parse(await file.text());
      const res = await importBackupData(parsed, { mode: "merge" });
      showTransferMsg(
        t("toast.importSuccess", {
          folders: res.folders_imported,
          decks: res.decks_imported,
          cards: res.cards_imported,
          books: res.books_imported ?? 0,
          lessons: res.lessons_imported ?? 0,
        })
      );
      await loadBooks();
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.importError"));
    }
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(t("books.deleteBookConfirm", { title: book.title }))) return;
    try {
      await deleteBook(book.id);
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t("books.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("books.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportAllBooks}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
          >
            ↓ {t("transfer.exportBooks")}
          </button>
          <input
            ref={importBooksRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBooks}
            className="hidden"
          />
          <button
            onClick={() => importBooksRef.current?.click()}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700"
          >
            ↑ {t("transfer.importBooks")}
          </button>
          <button
            onClick={() => setShowForm((prev) => !prev)}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {showForm ? t("dashboard.closeForm") : t("books.newBookBtn")}
          </button>
        </div>
      </div>

      {transferMsg && (
        <div className="animate-fade-slide-up mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-900">
          {transferMsg}
        </div>
      )}

      {/* Create Book Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="animate-scale-in mb-8 rounded-2xl border border-indigo-200 bg-white p-6 shadow-md"
        >
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
            {t("books.newBookTitle")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder={t("books.bookTitlePlaceholder")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
            <input
              type="text"
              placeholder={t("books.languagePlaceholder")}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder={t("books.categoryPlaceholder")}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder={t("books.descPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {Object.entries(COVER_DOTS).map(([key, dotClass]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCoverColor(key)}
                  className={`h-5 w-5 rounded-full transition ${dotClass} ${
                    coverColor === key
                      ? "scale-110 ring-2 ring-slate-900 ring-offset-2"
                      : "opacity-60 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("dashboard.cancel")}
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? t("dashboard.creating") : t("books.createBook")}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Language Filter */}
      <div className="mb-6 space-y-3">
        <input
          type="search"
          placeholder={t("books.searchBooks")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xs transition focus:border-indigo-500 focus:outline-none"
        />

        {languages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedLang("")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedLang === ""
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t("books.allLanguages")}
            </button>
            {languages.map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLang((prev) => (prev === lang ? "" : lang))}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedLang === lang
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Books Grid */}
      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">{t("books.loading")}</p>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-12 text-center text-sm text-slate-500">
          {t("books.empty")}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book, idx) => {
            const gradient = COVER_STYLES[book.cover_color] || COVER_STYLES.indigo;
            const progress =
              book.lesson_count > 0
                ? Math.round((book.completed_lessons / book.lesson_count) * 100)
                : 0;

            return (
              <div
                key={book.id}
                style={{ animationDelay: `${Math.min(idx * 50, 250)}ms` }}
                className="animate-fade-slide-up card-glide flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-lg"
              >
                {/* Book Spine / Cover Header */}
                <div className={`bg-gradient-to-r ${gradient} p-5 text-white`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {book.language && (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                          {book.language}
                        </span>
                      )}
                      {book.category && (
                        <span className="rounded-full bg-black/15 px-2.5 py-0.5 text-[11px] font-medium">
                          {book.category}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => handleExportBook(book)}
                        title={t("transfer.exportBook")}
                        className="rounded-md bg-black/15 px-2 py-0.5 text-xs text-white/85 transition hover:bg-black/30 hover:text-white"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => handleDelete(book)}
                        title={t("dashboard.delete")}
                        className="rounded-md bg-black/15 px-2 py-0.5 text-xs text-white/85 transition hover:bg-black/30 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-3 text-lg font-bold leading-snug">{book.title}</h3>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    {book.description && (
                      <p className="text-sm text-slate-600">{book.description}</p>
                    )}

                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {t("books.lessonsCount", {
                            completed: book.completed_lessons,
                            total: book.lesson_count,
                          })}
                        </span>
                        <span className="font-semibold text-slate-700">{progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-500`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/books/${book.id}`}
                    className="mt-5 block rounded-xl bg-slate-900 py-2.5 text-center text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
                  >
                    {t("books.openBook")} →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
