const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface Folder {
  id: number;
  name: string;
  description?: string | null;
  color: string;
  created_at?: string;
  deck_count: number;
}

export interface Deck {
  id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  folder_id?: number | null;
  folder_name?: string | null;
  created_at?: string;
  total_cards: number;
  due_cards: number;
}

export interface Card {
  id: number;
  deck_id: number;
  front: string;
  back: string;
  due_date: string;
}

export interface QuizQuestion {
  card_id: number;
  question: string;
  choices: string[];
  correct_answer: string;
}

export interface Book {
  id: number;
  title: string;
  description?: string | null;
  language?: string | null;
  category?: string | null;
  cover_color: string;
  created_at?: string;
  lesson_count: number;
  completed_lessons: number;
}

export interface Lesson {
  id: number;
  book_id: number;
  title: string;
  content: string;
  exercise_prompt: string;
  exercise_solution: string;
  order_index: number;
  completed: boolean;
  created_at?: string;
}

export interface ImportResult {
  folders_imported: number;
  decks_imported: number;
  cards_imported: number;
  books_imported?: number;
  lessons_imported?: number;
}

// --- Export & Import (Global & Granular) ---
export interface ExportOptions {
  folderId?: number;
  deckId?: number;
  category?: string;
  bookId?: number;
  booksOnly?: boolean;
  language?: string;
}

export interface ImportOptions {
  mode?: "merge" | "replace";
  targetFolderId?: number;
  targetCategory?: string;
  targetDeckId?: number;
  targetBookId?: number;
}

export async function exportBackupData(options?: ExportOptions): Promise<unknown> {
  const params = new URLSearchParams();
  if (options?.folderId !== undefined) params.set("folder_id", String(options.folderId));
  if (options?.deckId !== undefined) params.set("deck_id", String(options.deckId));
  if (options?.category && options.category.trim()) params.set("category", options.category.trim());
  if (options?.bookId !== undefined) params.set("book_id", String(options.bookId));
  if (options?.booksOnly) params.set("books_only", "true");
  if (options?.language && options.language.trim()) params.set("language", options.language.trim());

  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/export${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to export data");
  return res.json();
}

export function triggerJsonDownload(data: unknown, filenameBase: string): void {
  const safeBase = filenameBase
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\u00c0-\u024f_-]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "backup";

  const dateStr = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `boosted-${safeBase}-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importBackupData(
  payload: unknown,
  modeOrOptions: "merge" | "replace" | ImportOptions = "merge"
): Promise<ImportResult> {
  const opts: ImportOptions =
    typeof modeOrOptions === "string" ? { mode: modeOrOptions } : modeOrOptions;

  const extra: Record<string, unknown> = {
    mode: opts.mode || "merge",
  };
  if (opts.targetFolderId !== undefined) extra.target_folder_id = opts.targetFolderId;
  if (opts.targetCategory !== undefined) extra.target_category = opts.targetCategory;
  if (opts.targetDeckId !== undefined) extra.target_deck_id = opts.targetDeckId;
  if (opts.targetBookId !== undefined) extra.target_book_id = opts.targetBookId;

  const body =
    typeof payload === "object" && payload !== null
      ? { ...(payload as Record<string, unknown>), ...extra }
      : payload;

  const res = await fetch(`${API_BASE}/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to import data");
  }
  return res.json();
}

// --- Folders ---
export async function fetchFolders(q?: string): Promise<Folder[]> {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set("q", q.trim());
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/folders${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load folders");
  return res.json();
}

export async function createFolder(payload: {
  name: string;
  description?: string;
  color?: string;
}): Promise<Folder> {
  const res = await fetch(`${API_BASE}/folders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create folder");
  return res.json();
}

export async function updateFolder(
  folderId: number,
  payload: { name?: string; description?: string | null; color?: string }
): Promise<Folder> {
  const res = await fetch(`${API_BASE}/folders/${folderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update folder");
  return res.json();
}

export async function deleteFolder(folderId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/folders/${folderId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete folder");
}

// --- Categories ---
export async function fetchCategories(): Promise<string[]> {
  const res = await fetch(`${API_BASE}/categories`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load categories");
  return res.json();
}

// --- Decks ---
export async function fetchDecks(filters?: {
  folderId?: number;
  unassigned?: boolean;
  category?: string;
  q?: string;
}): Promise<Deck[]> {
  const params = new URLSearchParams();
  if (filters?.unassigned) {
    params.set("unassigned", "true");
  } else if (filters?.folderId !== undefined) {
    params.set("folder_id", String(filters.folderId));
  }
  if (filters?.category && filters.category.trim()) {
    params.set("category", filters.category.trim());
  }
  if (filters?.q && filters.q.trim()) {
    params.set("q", filters.q.trim());
  }
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/decks${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load decks");
  return res.json();
}

export async function createDeck(payload: {
  title: string;
  description?: string;
  category?: string;
  folder_id?: number | null;
}): Promise<Deck> {
  const res = await fetch(`${API_BASE}/decks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create deck");
  return res.json();
}

export async function updateDeck(
  deckId: number,
  payload: {
    title?: string;
    description?: string | null;
    category?: string | null;
    folder_id?: number | null;
  }
): Promise<Deck> {
  const res = await fetch(`${API_BASE}/decks/${deckId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update deck");
  return res.json();
}

export async function deleteDeck(deckId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/decks/${deckId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete deck");
}

export async function fetchDeck(deckId: string): Promise<Deck> {
  const res = await fetch(`${API_BASE}/decks/${deckId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Deck not found");
  return res.json();
}

// --- Study, Quiz & Cards ---
export async function fetchDueCards(deckId: string): Promise<Card[]> {
  const res = await fetch(`${API_BASE}/decks/${deckId}/study`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load due cards");
  return res.json();
}

export async function fetchQuiz(deckId: string, limit?: number): Promise<QuizQuestion[]> {
  const qs = limit !== undefined ? `?limit=${limit}` : "";
  const res = await fetch(`${API_BASE}/decks/${deckId}/quiz${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate quiz");
  }
  return res.json();
}

export async function submitReview(cardId: number, rating: 1 | 2 | 3 | 4): Promise<Card> {
  const res = await fetch(`${API_BASE}/cards/${cardId}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating }),
  });
  if (!res.ok) throw new Error("Failed to save review");
  return res.json();
}

export async function fetchDeckCards(deckId: string): Promise<Card[]> {
  const res = await fetch(`${API_BASE}/decks/${deckId}/cards`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load cards");
  return res.json();
}

export async function createCard(deckId: string, front: string, back: string): Promise<Card> {
  const res = await fetch(`${API_BASE}/decks/${deckId}/cards`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ front, back }),
  });
  if (!res.ok) throw new Error("Failed to create card");
  return res.json();
}

export async function updateCard(cardId: number, front: string, back: string): Promise<Card> {
  const res = await fetch(`${API_BASE}/cards/${cardId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ front, back }),
  });
  if (!res.ok) throw new Error("Failed to update card");
  return res.json();
}

export async function deleteCard(cardId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/cards/${cardId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete card");
}

// --- Books & Lessons ---
export async function fetchBooks(filters?: { q?: string; language?: string }): Promise<Book[]> {
  const params = new URLSearchParams();
  if (filters?.q && filters.q.trim()) params.set("q", filters.q.trim());
  if (filters?.language && filters.language.trim()) params.set("language", filters.language.trim());
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/books${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load books");
  return res.json();
}

export async function createBook(payload: {
  title: string;
  description?: string;
  language?: string;
  category?: string;
  cover_color?: string;
}): Promise<Book> {
  const res = await fetch(`${API_BASE}/books`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create book");
  return res.json();
}

export async function fetchBook(bookId: string): Promise<Book> {
  const res = await fetch(`${API_BASE}/books/${bookId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Book not found");
  return res.json();
}

export async function updateBook(
  bookId: number,
  payload: {
    title?: string;
    description?: string | null;
    language?: string | null;
    category?: string | null;
    cover_color?: string;
  }
): Promise<Book> {
  const res = await fetch(`${API_BASE}/books/${bookId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update book");
  return res.json();
}

export async function deleteBook(bookId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/books/${bookId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete book");
}

export async function fetchBookLessons(bookId: string): Promise<Lesson[]> {
  const res = await fetch(`${API_BASE}/books/${bookId}/lessons`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load lessons");
  return res.json();
}

export async function createLesson(
  bookId: string,
  payload: {
    title: string;
    content: string;
    exercise_prompt: string;
    exercise_solution: string;
    order_index?: number;
  }
): Promise<Lesson> {
  const res = await fetch(`${API_BASE}/books/${bookId}/lessons`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create lesson");
  return res.json();
}

export async function updateLesson(
  lessonId: number,
  payload: {
    title?: string;
    content?: string;
    exercise_prompt?: string;
    exercise_solution?: string;
    order_index?: number;
    completed?: boolean;
  }
): Promise<Lesson> {
  const res = await fetch(`${API_BASE}/lessons/${lessonId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update lesson");
  return res.json();
}

export async function deleteLesson(lessonId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lessons/${lessonId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete lesson");
}
