import type { Metadata } from "next";
import "./globals.css";
import ClientShell from "@/components/ClientShell";

export const metadata: Metadata = {
  title: "Boosted — Solo Flashcards & Quiz",
  description: "FSRS Spaced Repetition, Match, Write & Quiz in solo mode",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
