"use client";

import { useEffect, useState } from "react";
import { LanguageProvider } from "@/lib/i18n";
import TopBar from "@/components/TopBar";

export default function ClientShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <LanguageProvider>
      <TopBar />
      <div className="animate-fade-slide-up">{children}</div>
    </LanguageProvider>
  );
}
