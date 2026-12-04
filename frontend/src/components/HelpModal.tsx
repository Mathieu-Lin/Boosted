"use client";

import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpModal({ open, onClose }: HelpModalProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sections = [
    {
      title: t("help.foldersTitle"),
      body: t("help.foldersBody"),
      accent: "border-l-indigo-500 bg-indigo-50/40",
    },
    {
      title: t("help.booksTitle"),
      body: t("help.booksBody"),
      accent: "border-l-rose-500 bg-rose-50/40",
    },
    {
      title: t("help.studyTitle"),
      body: t("help.studyBody"),
      accent: "border-l-violet-500 bg-violet-50/40",
    },
    {
      title: t("help.matchTitle"),
      body: t("help.matchBody"),
      accent: "border-l-emerald-500 bg-emerald-50/40",
    },
    {
      title: t("help.backupTitle"),
      body: t("help.backupBody"),
      accent: "border-l-amber-500 bg-amber-50/40",
    },
  ];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-slide-in-right flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t("help.title")}</h2>
            <p className="mt-1 text-xs text-slate-500">{t("help.subtitle")}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {sections.map((sec, idx) => (
            <div
              key={idx}
              className={`rounded-r-xl border border-l-4 border-slate-200/80 p-4 ${sec.accent}`}
            >
              <h3 className="text-sm font-semibold text-slate-900">{sec.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{sec.body}</p>
            </div>
          ))}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t("help.shortcutsTitle")}
            </h3>
            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span>{t("help.shortcutFlip")}</span>
                <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] shadow-2xs">
                  Space
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>{t("help.shortcutRate")}</span>
                <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] shadow-2xs">
                  1 · 2 · 3 · 4
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>{t("help.shortcutAdd")}</span>
                <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] shadow-2xs">
                  Ctrl + Enter
                </kbd>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            {t("help.gotIt")}
          </button>
        </div>
      </div>
    </div>
  );
}
