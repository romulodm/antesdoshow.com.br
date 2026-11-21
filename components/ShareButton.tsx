"use client";

import { useEffect, useState } from "react";
import { Pill } from "./ui";

/** Copies the current URL (which carries the scenario) and shows a short confirmation. */
export function ShareButton({ className }: { className?: string }) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 1800);
    return () => clearTimeout(timer);
  }, [message]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage("Link copiado");
    } catch {
      setMessage("Copie o endereço da barra do navegador");
    }
  }

  return (
    <>
      <Pill onClick={copyLink} className={className}>
        Copiar link
      </Pill>
      {message && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-line bg-[#222] px-3.5 py-2"
        >
          {message}
        </div>
      )}
    </>
  );
}
