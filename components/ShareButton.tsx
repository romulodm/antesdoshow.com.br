"use client";

import { useEffect, useState } from "react";

export function ShareButton() {
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 1800);
    return () => clearTimeout(t);
  }, [msg]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMsg("Link copiado");
    } catch {
      setMsg("Copie o endereço da barra do navegador");
    }
  }

  return (
    <>
      <button type="button" className="pill" onClick={copy}>
        Copiar link
      </button>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
