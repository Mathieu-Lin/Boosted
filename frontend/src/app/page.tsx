"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Deck,
  Folder,
  fetchDecks,
  fetchFolders,
  fetchCategories,
  createDeck,
  updateDeck,
  deleteDeck,
  createFolder,
  updateFolder,
  deleteFolder,
  exportBackupData,
  importBackupData,
  triggerJsonDownload,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const FOLDER_COLORS: Record<string, { dot: string }> = {
  indigo: { dot: "bg-indigo-500" },
  emerald: { dot: "bg-emerald-500" },
  amber: { dot: "bg-amber-500" },
  rose: { dot: "bg-rose-500" },
  sky: { dot: "bg-sky-500" },
  violet: { dot: "bg-violet-500" },
};

type FolderFilter = "all" | "unassigned" | number;

export default function DashboardPage() {
  const { t } = useI18n();

  // Data
  const [folders, setFolders] = useState<Folder[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingDecks, setLoadingDecks] = useState(true);

  // Filters & Search
  const [selectedFolder, setSelectedFolder] = useState<FolderFilter>("all");
  const [folderSearch, setFolderSearch] = useState("");
  const [deckSearch, setDeckSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  // New folder form
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderColor, setFolderColor] = useState("indigo");
  const [creatingFolder, setCreatingFolder] = useState(false);

  // Edit folder inline state
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [editFolderName, setEditFolderName] = useState("");
  const [editFolderColor, setEditFolderColor] = useState("indigo");
  const [savingFolder, setSavingFolder] = useState(false);

  // New deck form
  const [showDeckForm, setShowDeckForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [deckFolderId, setDeckFolderId] = useState<string>("");
  const [creatingDeck, setCreatingDeck] = useState(false);

  // Scoped export/import
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const scopedFileInputRef = useRef<HTMLInputElement>(null);
  const scopedImportTargetRef = useRef<{ folderId?: number; category?: string }>({});

  const loadFoldersAndCategories = useCallback(async () => {
    try {
      const [foldersData, categoriesData] = await Promise.all([
        fetchFolders(folderSearch),
        fetchCategories(),
      ]);
      setFolders(foldersData);
      setCategories(categoriesData);
    } catch (err) {
      console.error(err);
    }
  }, [folderSearch]);

  const loadDecks = useCallback(async () => {
    setLoadingDecks(true);
    try {
      const data = await fetchDecks({
        folderId: typeof selectedFolder === "number" ? selectedFolder : undefined,
        unassigned: selectedFolder === "unassigned",
        category: selectedCategory || undefined,
        q: deckSearch || undefined,
      });
      setDecks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDecks(false);
    }
  }, [selectedFolder, selectedCategory, deckSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFoldersAndCategories();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadFoldersAndCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDecks();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadDecks]);

  // Refresh immediately when user imports a JSON backup via TopBar
  useEffect(() => {
    const onImported = () => {
      loadFoldersAndCategories();
      loadDecks();
    };
    window.addEventListener("boosted:data-imported", onImported);
    return () => window.removeEventListener("boosted:data-imported", onImported);
  }, [loadFoldersAndCategories, loadDecks]);

  useEffect(() => {
    if (typeof selectedFolder === "number") {
      setDeckFolderId(String(selectedFolder));
    } else {
      setDeckFolderId("");
    }
  }, [selectedFolder]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim() || creatingFolder) return;
    setCreatingFolder(true);
    try {
      const created = await createFolder({
        name: folderName.trim(),
        color: folderColor,
      });
      setFolderName("");
      setShowFolderForm(false);
      await loadFoldersAndCategories();
      setSelectedFolder(created.id);
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingFolder(false);
    }
  };

  const startEditFolder = (folder: Folder, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFolderId(folder.id);
    setEditFolderName(folder.name);
    setEditFolderColor(folder.color || "indigo");
  };

  const handleSaveEditFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingFolderId === null || !editFolderName.trim() || savingFolder) return;
    setSavingFolder(true);
    try {
      await updateFolder(editingFolderId, {
        name: editFolderName.trim(),
        color: editFolderColor,
      });
      setEditingFolderId(null);
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingFolder(false);
    }
  };

  const handleDeleteFolder = async (folder: Folder, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(t("dashboard.deleteFolderConfirm", { name: folder.name }))) {
      return;
    }
    try {
      await deleteFolder(folder.id);
      if (selectedFolder === folder.id) {
        setSelectedFolder("all");
      }
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || creatingDeck) return;
    setCreatingDeck(true);
    try {
      await createDeck({
        title: title.trim(),
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        folder_id: deckFolderId ? Number(deckFolderId) : null,
      });
      setTitle("");
      setDescription("");
      setCategory("");
      setShowDeckForm(false);
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingDeck(false);
    }
  };

  const handleMoveDeck = async (deckId: number, newFolderValue: string) => {
    try {
      await updateDeck(deckId, {
        folder_id: newFolderValue ? Number(newFolderValue) : null,
      });
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDeck = async (deck: Deck) => {
    if (
      !window.confirm(
        t("dashboard.deleteDeckConfirm", { title: deck.title, count: deck.total_cards })
      )
    ) {
      return;
    }
    try {
      await deleteDeck(deck.id);
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
    }
  };

  const notifyTransfer = (msg: string) => {
    setTransferNotice(msg);
    setTimeout(() => {
      setTransferNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleExportFolder = async (folder: Folder, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const data = await exportBackupData({ folderId: folder.id });
      triggerJsonDownload(data, `folder-${folder.name}`);
      notifyTransfer(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      notifyTransfer(t("toast.exportError"));
    }
  };

  const handleExportCategory = async (cat: string) => {
    try {
      const data = await exportBackupData({ category: cat });
      triggerJsonDownload(data, `category-${cat}`);
      notifyTransfer(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      notifyTransfer(t("toast.exportError"));
    }
  };

  const handleExportDeck = async (deck: Deck) => {
    try {
      const data = await exportBackupData({ deckId: deck.id });
      triggerJsonDownload(data, `deck-${deck.title}`);
      notifyTransfer(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      notifyTransfer(t("toast.exportError"));
    }
  };

  const triggerScopedImport = (target: { folderId?: number; category?: string }) => {
    scopedImportTargetRef.current = target;
    scopedFileInputRef.current?.click();
  };

  const handleScopedFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const parsed = JSON.parse(await file.text());
      const target = scopedImportTargetRef.current;
      const result = await importBackupData(parsed, {
        mode: "merge",
        targetFolderId: target.folderId,
        targetCategory: target.category,
      });
      notifyTransfer(
        t("toast.importSuccess", {
          folders: result.folders_imported,
          decks: result.decks_imported,
          cards: result.cards_imported,
          books: result.books_imported ?? 0,
          lessons: result.lessons_imported ?? 0,
        })
      );
      await Promise.all([loadFoldersAndCategories(), loadDecks()]);
    } catch (err) {
      console.error(err);
      notifyTransfer(t("toast.importError"));
    }
  };

  const activeFolderObj =
    typeof selectedFolder === "number"
      ? folders.find((f) => f.id === selectedFolder)
      : null;

  const headingTitle =
    selectedFolder === "all"
      ? t("dashboard.allDecks")
      : selectedFolder === "unassigned"
      ? t("dashboard.unassigned")
      : activeFolderObj?.name || t("dashboard.folders");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      {/* Sub-header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {headingTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("app.tagline")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <input
            ref={scopedFileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleScopedFileChange}
            className="hidden"
          />
          {activeFolderObj && (
            <>
              <button
                onClick={() => handleExportFolder(activeFolderObj)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
              >
                ↓ {t("transfer.exportFolder")}
              </button>
              <button
                onClick={() => triggerScopedImport({ folderId: activeFolderObj.id })}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700"
              >
                ↑ {t("transfer.importFolder")}
              </button>
            </>
          )}
          <button
            onClick={() => setShowDeckForm((prev) => !prev)}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-indigo-200"
          >
            {showDeckForm ? t("dashboard.closeForm") : t("dashboard.newDeckBtn")}
          </button>
        </div>
      </div>

      {transferNotice && (
        <div className="animate-fade-slide-up mb-5 rounded-xl border border-indigo-200 bg-indigo-50/90 px-4 py-2.5 text-xs font-medium text-indigo-900">
          {transferNotice}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* ================= SIDEBAR: FOLDERS ================= */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {t("dashboard.folders")}
              </h2>
              <button
                onClick={() => setShowFolderForm((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                {showFolderForm ? t("dashboard.cancel") : t("dashboard.newFolderBtn")}
              </button>
            </div>

            <input
              type="search"
              placeholder={t("dashboard.searchFolder")}
              value={folderSearch}
              onChange={(e) => setFolderSearch(e.target.value)}
              className="mb-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs transition focus:border-indigo-500 focus:bg-white focus:outline-none"
            />

            {showFolderForm && (
              <form
                onSubmit={handleCreateFolder}
                className="animate-scale-in mb-3 space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3"
              >
                <input
                  type="text"
                  placeholder={t("dashboard.folderNamePlaceholder")}
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  required
                />
                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5">
                    {Object.entries(FOLDER_COLORS).map(([key, styles]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFolderColor(key)}
                        className={`h-4 w-4 rounded-full transition ${styles.dot} ${
                          folderColor === key
                            ? "scale-110 ring-2 ring-slate-900 ring-offset-1"
                            : "opacity-60 hover:opacity-100"
                        }`}
                        title={key}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingFolder}
                    className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {t("dashboard.create")}
                  </button>
                </div>
              </form>
            )}

            <nav className="space-y-1">
              <button
                onClick={() => setSelectedFolder("all")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-all duration-200 ${
                  selectedFolder === "all"
                    ? "bg-indigo-50 font-semibold text-indigo-700 shadow-2xs"
                    : "text-slate-700 hover:translate-x-0.5 hover:bg-slate-100"
                }`}
              >
                <span>{t("dashboard.allDecks")}</span>
              </button>

              <button
                onClick={() => setSelectedFolder("unassigned")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-all duration-200 ${
                  selectedFolder === "unassigned"
                    ? "bg-indigo-50 font-semibold text-indigo-700 shadow-2xs"
                    : "text-slate-700 hover:translate-x-0.5 hover:bg-slate-100"
                }`}
              >
                <span>{t("dashboard.unassigned")}</span>
              </button>

              <div className="my-2 border-t border-slate-100" />

              {folders.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400">
                  {folderSearch ? t("dashboard.noFoldersFound") : t("dashboard.noFoldersCreated")}
                </p>
              ) : (
                folders.map((folder) => {
                  const colorStyle = FOLDER_COLORS[folder.color] || FOLDER_COLORS.indigo;
                  const isActive = selectedFolder === folder.id;
                  const isEditingThis = editingFolderId === folder.id;

                  if (isEditingThis) {
                    return (
                      <form
                        key={folder.id}
                        onSubmit={handleSaveEditFolder}
                        className="animate-scale-in space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5"
                      >
                        <input
                          type="text"
                          value={editFolderName}
                          onChange={(e) => setEditFolderName(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                          required
                          autoFocus
                        />
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1.5">
                            {Object.entries(FOLDER_COLORS).map(([key, styles]) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setEditFolderColor(key)}
                                className={`h-3.5 w-3.5 rounded-full transition ${styles.dot} ${
                                  editFolderColor === key
                                    ? "scale-110 ring-2 ring-slate-900 ring-offset-1"
                                    : "opacity-60 hover:opacity-100"
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingFolderId(null)}
                              className="rounded px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-200"
                            >
                              ✕
                            </button>
                            <button
                              type="submit"
                              disabled={savingFolder}
                              className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                              ✓
                            </button>
                          </div>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={folder.id}
                      onClick={() => setSelectedFolder(folder.id)}
                      className={`group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-all duration-200 ${
                        isActive
                          ? "bg-indigo-50 font-semibold text-indigo-700 shadow-2xs"
                          : "text-slate-700 hover:translate-x-0.5 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorStyle.dot}`} />
                        <span className="truncate">{folder.name}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-400">{folder.deck_count}</span>
                        <button
                          onClick={(e) => handleExportFolder(folder, e)}
                          title={t("transfer.exportFolder")}
                          className="hidden rounded px-1 text-xs text-slate-400 hover:bg-indigo-100 hover:text-indigo-700 group-hover:inline-block"
                        >
                          ↓
                        </button>
                        <button
                          onClick={(e) => startEditFolder(folder, e)}
                          title={t("dashboard.editFolder")}
                          className="hidden rounded px-1 text-xs text-slate-400 hover:bg-indigo-100 hover:text-indigo-700 group-hover:inline-block"
                        >
                          ✎
                        </button>
                        <button
                          onClick={(e) => handleDeleteFolder(folder, e)}
                          title={t("dashboard.delete")}
                          className="hidden rounded px-1 text-xs text-slate-400 hover:bg-rose-100 hover:text-rose-600 group-hover:inline-block"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </nav>
          </div>
        </aside>

        {/* ================= MAIN AREA: DECKS ================= */}
        <section className="space-y-6">
          {showDeckForm && (
            <form
              onSubmit={handleCreateDeck}
              className="animate-scale-in rounded-2xl border border-indigo-200 bg-white p-5 shadow-md"
            >
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                {t("dashboard.newDeckTitle")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder={t("dashboard.deckTitlePlaceholder")}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  required
                />
                <input
                  type="text"
                  placeholder={t("dashboard.categoryPlaceholder")}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  list="existing-categories"
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <datalist id="existing-categories">
                  {categories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>

                <input
                  type="text"
                  placeholder={t("dashboard.descriptionPlaceholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <select
                  value={deckFolderId}
                  onChange={(e) => setDeckFolderId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">{t("dashboard.unassigned")}</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {t("dashboard.folderOption", { name: f.name })}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeckForm(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t("dashboard.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={creatingDeck}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {creatingDeck ? t("dashboard.creating") : t("dashboard.createDeck")}
                </button>
              </div>
            </form>
          )}

          {/* Search & Category Filters */}
          <div className="space-y-3">
            <input
              type="search"
              placeholder={
                activeFolderObj
                  ? t("dashboard.searchInFolder", { name: activeFolderObj.name })
                  : t("dashboard.searchDecks")
              }
              value={deckSearch}
              onChange={(e) => setDeckSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xs transition focus:border-indigo-500 focus:shadow-sm focus:outline-none"
            />

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setSelectedCategory("")}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${
                    selectedCategory === ""
                      ? "bg-slate-900 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:bg-slate-50"
                  }`}
                >
                  {t("dashboard.allCategories")}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === cat ? "" : cat))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${
                      selectedCategory === cat
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:bg-slate-50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              
                {selectedCategory && (
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      onClick={() => handleExportCategory(selectedCategory)}
                      className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      ↓ {t("transfer.exportCategory", { name: selectedCategory })}
                    </button>
                    <button
                      onClick={() =>
                        triggerScopedImport({
                          category: selectedCategory,
                          folderId: typeof selectedFolder === "number" ? selectedFolder : undefined,
                        })
                      }
                      className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      ↑ {t("transfer.importCategory", { name: selectedCategory })}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Deck Grid */}
          {loadingDecks ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {t("dashboard.loadingDecks")}
            </p>
          ) : decks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center text-sm text-slate-500">
              {t("dashboard.noDecksMatch")}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {decks.map((deck, idx) => (
                <div
                  key={deck.id}
                  style={{ animationDelay: `${Math.min(idx * 45, 250)}ms` }}
                  className="animate-fade-slide-up card-glide flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-semibold text-slate-900">
                        {deck.title}
                      </h3>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => handleExportDeck(deck)}
                          title={t("transfer.exportDeck")}
                          className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => handleDeleteDeck(deck)}
                          title={t("dashboard.delete")}
                          className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          {t("dashboard.delete")}
                        </button>
                      </div>
                    </div>

                    {deck.description && (
                      <p className="mt-1 text-sm text-slate-600">
                        {deck.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {deck.category && (
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                          {deck.category}
                        </span>
                      )}
                      {deck.folder_name && selectedFolder === "all" && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {t("dashboard.folderOption", { name: deck.folder_name })}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {deck.total_cards === 1
                          ? t("dashboard.cardSingular", { count: deck.total_cards })
                          : t("dashboard.cardPlural", { count: deck.total_cards })}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          deck.due_cards > 0
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {deck.due_cards > 0
                          ? t("dashboard.dueCount", { count: deck.due_cards })
                          : t("dashboard.upToDate")}
                      </span>
                    </div>

                    {folders.length > 0 && (
                      <div className="mt-3">
                        <select
                          aria-label={t("deck.folderLabel")}
                          value={deck.folder_id ?? ""}
                          onChange={(e) => handleMoveDeck(deck.id, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 transition focus:border-indigo-400 focus:bg-white focus:outline-none"
                        >
                          <option value="">{t("dashboard.unassigned")}</option>
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {t("dashboard.folderOption", { name: f.name })}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Quizlet & FSRS Modes */}
                  <div className="mt-5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/study/${deck.id}`}
                        className="rounded-xl bg-indigo-600 py-2 text-center text-xs font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-indigo-700"
                      >
                        {t("dashboard.modeStudy")}
                      </Link>
                      <Link
                        href={`/match/${deck.id}`}
                        className="rounded-xl bg-emerald-600 py-2 text-center text-xs font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-emerald-700"
                      >
                        {t("dashboard.modeMatch")}
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <Link
                        href={`/write/${deck.id}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-center text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                      >
                        {t("dashboard.modeWrite")}
                      </Link>
                      <Link
                        href={`/quiz/${deck.id}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-center text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                      >
                        {t("dashboard.modeQuiz")}
                      </Link>
                      <Link
                        href={`/decks/${deck.id}`}
                        className="rounded-xl border border-slate-200 bg-white py-1.5 text-center text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                      >
                        {t("dashboard.modeCards")}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
