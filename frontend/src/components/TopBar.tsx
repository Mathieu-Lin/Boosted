"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { exportBackupData, importBackupData } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import HelpModal from "@/components/HelpModal";

export default function TopBar() {
  const pathname = usePathname();
  const { locale, setLocale, t } = useI18n();
  const [helpOpen, setHelpOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isBooksActive = pathname?.startsWith("/books");

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const data = await exportBackupData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `boosted-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("success", t("toast.exportSuccess"));
    } catch (err) {
      console.error(err);
      showToast("error", t("toast.exportError"));
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = await importBackupData(parsed, "merge");
      showToast(
        "success",
        t("toast.importSuccess", {
          folders: result.folders_imported,
          decks: result.decks_imported,
          cards: result.cards_imported,
          books: result.books_imported ?? 0,
          lessons: result.lessons_imported ?? 0,
        })
      );
      window.dispatchEvent(new CustomEvent("boosted:data-imported"));
    } catch (err) {
      console.error(err);
      showToast("error", t("toast.importError"));
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          {/* Brand + Primary Navigation */}
          <div className="flex items-center gap-4 sm:gap-6">
            <Link
              href="/"
              className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-black text-white shadow-sm transition duration-300 group-hover:scale-105 group-hover:shadow-indigo-200">
                B
              </span>
              <span className="hidden bg-gradient-to-r from-slate-900 to-indigo-700 bg-clip-text text-transparent sm:inline">
                {t("app.name")}
              </span>
            </Link>

            <nav className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1 text-xs font-semibold">
              <Link
                href="/"
                className={`rounded-lg px-3 py-1.5 transition-all duration-200 ${
                  !isBooksActive
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("nav.decks")}
              </Link>
              <Link
                href="/books"
                className={`rounded-lg px-3 py-1.5 transition-all duration-200 ${
                  isBooksActive
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t("nav.books")}
              </Link>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={handleExport}
              disabled={exporting}
              title={t("nav.export")}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 disabled:opacity-50"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
              </svg>
              <span className="hidden md:inline">
                {exporting ? t("nav.exporting") : t("nav.export")}
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              title={t("nav.import")}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/40 hover:text-emerald-700 disabled:opacity-50"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M17 8l-5-5-5 5M12 3v12" />
              </svg>
              <span className="hidden md:inline">
                {importing ? t("nav.importing") : t("nav.import")}
              </span>
            </button>

            <div
              className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Language"
            >
              <button
                onClick={() => setLocale("en")}
                className={`rounded-md px-2 py-1 transition-all duration-200 ${
                  locale === "en"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLocale("fr")}
                className={`rounded-md px-2 py-1 transition-all duration-200 ${
                  locale === "fr"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                FR
              </button>
            </div>

            <button
              onClick={() => setHelpOpen(true)}
              aria-label={t("nav.help")}
              title={t("nav.help")}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-sm font-bold text-indigo-700 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:bg-indigo-600 hover:text-white hover:shadow-md"
            >
              ?
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div
          className={`animate-fade-slide-up fixed right-5 bottom-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-xs font-medium shadow-lg backdrop-blur-md ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50/95 text-emerald-900"
              : "border-rose-200 bg-rose-50/95 text-rose-900"
          }`}
        >
          {toast.message}
        </div>
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
