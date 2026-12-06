"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Card,
  Deck,
  Folder,
  fetchDeck,
  fetchDeckCards,
  fetchFolders,
  updateDeck,
  createCard,
  updateCard,
  deleteCard,
  exportBackupData,
  importBackupData,
  triggerJsonDownload,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function DeckManagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();

  const [deck, setDeck] = useState<Deck | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  const [deckTitle, setDeckTitle] = useState("");
  const [deckDescription, setDeckDescription] = useState("");
  const [deckCategory, setDeckCategory] = useState("");
  const [deckFolderId, setDeckFolderId] = useState<string>("");
  const [savingMeta, setSavingMeta] = useState(false);

  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([fetchDeck(id), fetchDeckCards(id), fetchFolders()])
      .then(([deckData, cardsData, foldersData]) => {
        setDeck(deckData);
        setDeckTitle(deckData.title || "");
        setDeckDescription(deckData.description || "");
        setDeckCategory(deckData.category || "");
        setDeckFolderId(deckData.folder_id ? String(deckData.folder_id) : "");
        setCards(cardsData);
        setFolders(foldersData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deck || savingMeta) return;
    setSavingMeta(true);
    try {
      if (!deckTitle.trim()) return;
      const updated = await updateDeck(deck.id, {
        title: deckTitle.trim(),
        description: deckDescription.trim() || null,
        category: deckCategory.trim() || null,
        folder_id: deckFolderId ? Number(deckFolderId) : null,
      });
      setDeck(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCreate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!front.trim() || !back.trim() || creating) return;

    setCreating(true);
    try {
      const newCard = await createCard(id, front.trim(), back.trim());
      setCards((prev) => [newCard, ...prev]);
      setFront("");
      setBack("");
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleKeyDownCreate = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      handleCreate();
    }
  };

  const startEdit = (card: Card) => {
    setEditingId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditFront("");
    setEditBack("");
  };

  const handleSaveEdit = async (cardId: number) => {
    if (!editFront.trim() || !editBack.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const updated = await updateCard(cardId, editFront.trim(), editBack.trim());
      setCards((prev) => prev.map((c) => (c.id === cardId ? updated : c)));
      cancelEdit();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEdit(false);
    }
  };

  const showTransferMsg = (msg: string) => {
    setTransferMsg(msg);
    setTimeout(() => setTransferMsg((prev) => (prev === msg ? null : prev)), 4000);
  };

  const handleExportDeck = async () => {
    if (!deck) return;
    try {
      const data = await exportBackupData({ deckId: deck.id });
      triggerJsonDownload(data, `deck-${deck.title}`);
      showTransferMsg(t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.exportError"));
    }
  };

  const handleImportCards = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !deck) return;
    e.target.value = "";
    try {
      const parsed = JSON.parse(await file.text());
      const res = await importBackupData(parsed, { mode: "merge", targetDeckId: deck.id });
      const refreshed = await fetchDeckCards(id);
      setCards(refreshed);
      showTransferMsg(t("transfer.cardsImported", { count: res.cards_imported }));
    } catch (err) {
      console.error(err);
      showTransferMsg(t("toast.importError"));
    }
  };

  const handleDelete = async (cardId: number) => {
    if (!window.confirm(t("deck.deleteCardConfirm"))) return;
    try {
      await deleteCard(cardId);
      setCards((prev) => prev.filter((c) => c.id !== cardId));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">{t("deck.loading")}</div>;
  }

  if (!deck) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-rose-600">{t("deck.notFound")}</p>
        <Link href="/" className="mt-4 inline-block text-sm underline">
          {t("deck.backHome")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      {/* Header & Modes */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            {t("nav.backToDecks")}
          </Link>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{deck.title}</h1>
          {deck.description && <p className="mt-1 text-slate-600">{deck.description}</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/study/${deck.id}`}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-indigo-700"
          >
            {t("dashboard.modeStudy")} ({cards.length})
          </Link>
          <Link
            href={`/match/${deck.id}`}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-emerald-700"
          >
            {t("dashboard.modeMatch")}
          </Link>
          <Link
            href={`/write/${deck.id}`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {t("dashboard.modeWrite")}
          </Link>
          <Link
            href={`/quiz/${deck.id}`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {t("dashboard.modeQuiz")}
          </Link>
          <button
            onClick={handleExportDeck}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            ↓ {t("transfer.exportDeck")}
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportCards}
            className="hidden"
          />
          <button
            onClick={() => importInputRef.current?.click()}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            ↑ {t("transfer.importCards")}
          </button>
        </div>
      </div>

      {transferMsg && (
        <div className="animate-fade-slide-up mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-900">
          {transferMsg}
        </div>
      )}

      {/* Deck Metadata (Title, Description, Folder & Category) */}
      <form
        onSubmit={handleSaveMeta}
        className="mb-8 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t("deck.titleLabel")}
            </label>
            <input
              type="text"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t("deck.descriptionLabel")}
            </label>
            <input
              type="text"
              value={deckDescription}
              onChange={(e) => setDeckDescription(e.target.value)}
              placeholder={t("dashboard.descriptionPlaceholder")}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t("deck.folderLabel")}
            </label>
            <select
              value={deckFolderId}
              onChange={(e) => setDeckFolderId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">{t("dashboard.unassigned")}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              {t("deck.categoryLabel")}
            </label>
            <input
              type="text"
              placeholder={t("dashboard.categoryPlaceholder")}
              value={deckCategory}
              onChange={(e) => setDeckCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingMeta}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {savingMeta ? t("deck.saving") : t("deck.saveMeta")}
          </button>
        </div>
      </form>

      {/* Quick Add Card */}
      <form
        onSubmit={handleCreate}
        className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            {t("deck.addCardTitle")}
          </h2>
          <span className="text-xs text-slate-400">{t("deck.shortcutHint")}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {t("deck.frontLabel")}
            </label>
            <textarea
              rows={3}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              onKeyDown={handleKeyDownCreate}
              placeholder={t("deck.frontPlaceholder")}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {t("deck.backLabel")}
            </label>
            <textarea
              rows={3}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              onKeyDown={handleKeyDownCreate}
              placeholder={t("deck.backPlaceholder")}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-indigo-600 px-6 py-2 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:opacity-50"
          >
            {creating ? t("deck.adding") : t("deck.addCardBtn")}
          </button>
        </div>
      </form>

      {/* Cards List */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          {t("deck.cardsListTitle", { count: cards.length })}
        </h2>

        {cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
            {t("deck.emptyCards")}
          </div>
        ) : (
          <div className="space-y-3">
            {cards.map((card) => {
              const isEditing = editingId === card.id;

              return (
                <div
                  key={card.id}
                  className="card-glide rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-500">
                            {t("deck.front")}
                          </label>
                          <textarea
                            rows={2}
                            value={editFront}
                            onChange={(e) => setEditFront(e.target.value)}
                            className="w-full rounded-xl border border-indigo-300 p-2.5 text-sm focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-500">
                            {t("deck.back")}
                          </label>
                          <textarea
                            rows={2}
                            value={editBack}
                            onChange={(e) => setEditBack(e.target.value)}
                            className="w-full rounded-xl border border-indigo-300 p-2.5 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={cancelEdit}
                          className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {t("dashboard.cancel")}
                        </button>
                        <button
                          onClick={() => handleSaveEdit(card.id)}
                          disabled={savingEdit}
                          className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {savingEdit ? t("deck.saving") : t("deck.save")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="grid flex-1 gap-4 sm:grid-cols-2">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {t("deck.front")}
                          </span>
                          <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-900">
                            {card.front}
                          </p>
                        </div>
                        <div className="border-t border-slate-100 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {t("deck.back")}
                          </span>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                            {card.back}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-2 self-end sm:self-start">
                        <button
                          onClick={() => startEdit(card)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                        >
                          {t("deck.edit")}
                        </button>
                        <button
                          onClick={() => handleDelete(card.id)}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                        >
                          {t("dashboard.delete")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
