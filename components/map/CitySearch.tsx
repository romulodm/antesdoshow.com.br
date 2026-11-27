"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchKey } from "@/lib/format";
import { byPopulation, type Municipality } from "@/lib/municipality";

const MAX_RESULTS = 8;

/** Names that start with the query come first, then names that contain it; larger cities first in each group. */
function findCities(municipalities: Municipality[], query: string): Municipality[] {
  const key = searchKey(query.trim());
  if (key.length < 2) return [];
  const starts = municipalities.filter((m) => m.key.startsWith(key)).sort(byPopulation);
  const contains = municipalities.filter((m) => !m.key.startsWith(key) && m.key.includes(key)).sort(byPopulation);
  return [...starts, ...contains].slice(0, MAX_RESULTS);
}

/** Search box under the map; picking a result opens the city. */
export function CitySearch({
  municipalities,
  onPick,
}: {
  municipalities: Municipality[];
  onPick: (m: Municipality) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  const results = useMemo(() => findCities(municipalities, query), [query, municipalities]);

  // Close the suggestions when clicking anywhere else.
  useEffect(() => {
    const closeOnOutsideClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", closeOnOutsideClick);
    return () => document.removeEventListener("click", closeOnOutsideClick);
  }, []);

  function pick(m: Municipality) {
    setQuery(`${m.nome} (${m.uf})`);
    setOpen(false);
    onPick(m);
  }

  return (
    <div
      ref={boxRef}
      data-tour="busca"
      className="relative mt-2.5 flex items-center gap-2.5 rounded-full border border-line bg-[#101012] py-1.5 pr-2 pl-4 focus-within:border-[#4a4a52]"
    >
      <label htmlFor={inputId} className="text-[12.5px] whitespace-nowrap text-muted">
        Buscar cidade
      </label>
      <input
        id={inputId}
        type="search"
        autoComplete="off"
        placeholder="ex.: Maringá, Rio Grande, Manaus"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) pick(results[0]);
          if (e.key === "Escape") setOpen(false);
        }}
        className="min-w-0 flex-1 border-0 bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-muted/70"
      />

      {open && query.trim().length >= 2 && (
        <ul
          role="listbox"
          aria-label="Sugestões"
          className="absolute inset-x-0 bottom-[calc(100%+6px)] z-[5] m-0 max-h-[260px] list-none overflow-auto rounded-[10px] border border-line bg-[#18181b] p-1"
        >
          {results.length === 0 ? (
            <li className="px-2.5 py-[7px] text-muted">Nenhuma cidade com esse nome</li>
          ) : (
            results.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => pick(m)}
                  className="flex w-full justify-between gap-2 rounded-[7px] px-2.5 py-[7px] text-left outline-none hover:bg-line focus:bg-line"
                >
                  <span>
                    {m.nome} <small className="text-muted">{m.uf}</small>
                  </span>
                  <small className={m.pass ? "text-yes" : "text-no"}>{m.pass ? "passa" : "barrada"}</small>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
