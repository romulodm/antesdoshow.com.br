"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { useSiteTab } from "../SiteTabs";
import { TourBridgeContext, type TourMapActions, type TourPlace } from "./bridge";
import { TOUR_STEPS, type TourStep } from "./steps";

/** localStorage key: set once the visitor took or dismissed the tour, so the invitation shows only once. */
const SEEN_KEY = "antesdoshow:tour";
const MARGIN = 12;
const GAP = 12;
const PAD = 6;
/** Width from which the side panels sit beside the map (Tailwind's xl here). */
const WIDE = 1180;

type Ctx = { start: () => void };
const TourContext = createContext<Ctx | null>(null);

function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage may be unavailable (private mode, blocked): the invitation just shows again next time */
  }
}

function wasSeen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

/** First element matching the selector that is actually laid out on screen. */
function findTarget(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

type Box = { top: number; left: number; width: number; height: number };

/**
 * Guided tour of the home page: highlights one part of the screen at a time, dims the rest and explains
 * how to read it. The steps follow the open view (criteria or spending). A small invitation appears on
 * the first visit; the "Como usar" button in the header starts it any time.
 */
export function TourProvider({ children }: { children: ReactNode }) {
  const site = useSiteTab();
  const tab = site?.tab ?? "criterios";
  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [invite, setInvite] = useState(false);
  const [place, setPlace] = useState<TourPlace | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const map = useRef<TourMapActions | null>(null);
  const before = useRef<{ uf: string | null; cityId: number | null } | null>(null);
  const registerMap = useCallback((actions: TourMapActions | null) => {
    map.current = actions;
  }, []);

  const start = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    const example = map.current?.pick() ?? null;
    before.current = map.current?.getFocus() ?? null;
    // Start from the whole country, so the first steps show the map as a newcomer sees it.
    if (before.current?.uf) map.current?.selectState(null);
    setPlace(example);
    // Skip the example steps if there is no example, and steps whose target isn't on screen in this layout.
    setSteps(TOUR_STEPS[tab].filter((s) => (s.action ? example != null : !s.target || findTarget(s.target) != null)));
    setIndex(0);
    setInvite(false);
    markSeen();
  }, [tab]);

  const close = useCallback(() => {
    setSteps(null);
    // Put the map back the way the visitor left it.
    const f = before.current;
    if (f?.cityId != null && f.uf) map.current?.selectCity(f.cityId, f.uf);
    else map.current?.selectState(f?.uf ?? null);
    opener.current?.focus?.();
  }, []);

  const runAction = useCallback(
    (action: TourStep["action"]) => {
      if (!place || !map.current) return;
      if (action === "estado") map.current.selectState(place.uf);
      else if (action === "cidade") map.current.selectCity(place.cityId, place.uf);
    },
    [place],
  );

  useEffect(() => {
    if (wasSeen()) return;
    const t = window.setTimeout(() => setInvite(true), 1500);
    return () => window.clearTimeout(t);
  }, []);

  const value = useMemo(() => ({ start }), [start]);

  return (
    <TourContext.Provider value={value}>
      <TourBridgeContext.Provider value={registerMap}>{children}</TourBridgeContext.Provider>
      {steps && steps.length > 0 && (
        <TourOverlay
          steps={steps}
          index={index}
          place={place}
          runAction={runAction}
          onIndex={setIndex}
          onClose={close}
        />
      )}
      {invite && !steps && (
        <TourInvite
          onStart={start}
          onDismiss={() => {
            markSeen();
            setInvite(false);
          }}
        />
      )}
    </TourContext.Provider>
  );
}

/** "?" button in the header, with a "Como usar" tooltip; renders nothing outside the home page. */
export function TourButton() {
  const ctx = useContext(TourContext);
  if (!ctx) return null;
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={ctx.start}
        aria-label="Como usar o mapa"
        className="grid size-[34px] shrink-0 place-items-center rounded-full border border-line-strong bg-[#101012] text-ink hover:border-[#5a5a62] hover:bg-panel"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8.6 8.8a3.5 3.5 0 0 1 6.8 1.2c0 2.3-3.4 3.1-3.4 4.6" />
          <path d="M12 18.6h.01" />
        </svg>
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-[calc(100%+8px)] right-0 rounded-md bg-[#fafaf9] px-2 py-1 text-[12px] font-medium whitespace-nowrap text-[#0b0b0c] opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 lg:right-auto lg:left-1/2 lg:-translate-x-1/2"
      >
        Como usar
      </span>
    </span>
  );
}

function TourInvite({ onStart, onDismiss }: { onStart: () => void; onDismiss: () => void }) {
  return (
    <div
      role="dialog"
      aria-labelledby="tour-invite-title"
      className="fixed inset-x-3 bottom-3 z-50 rounded-[14px] border border-line bg-panel p-4 shadow-[0_12px_40px_rgba(0,0,0,0.5)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[340px]"
    >
      <p id="tour-invite-title" className="m-0 text-[14px] font-semibold text-ink">
        Primeira vez aqui?
      </p>
      <p className="mt-1 mb-3 text-[13px] leading-[1.5] text-muted">
        Um tour de um minuto mostra como usar o mapa e como ler os números.
      </p>
      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={onDismiss} className="px-2 py-1.5 text-[13px] text-muted hover:text-ink">
          Agora não
        </button>
        <button
          type="button"
          onClick={onStart}
          className="rounded-full bg-ink px-4 py-[7px] text-[13px] font-semibold text-page hover:bg-white"
        >
          Fazer o tour
        </button>
      </div>
    </div>
  );
}

function TourOverlay({
  steps,
  index,
  place,
  runAction,
  onIndex,
  onClose,
}: {
  steps: TourStep[];
  index: number;
  place: TourPlace | null;
  runAction: (action: TourStep["action"]) => void;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const step = steps[index];
  const title = typeof step.title === "function" ? (place ? step.title(place) : "") : step.title;
  const body = typeof step.body === "function" ? (place ? step.body(place) : null) : step.body;
  const last = index === steps.length - 1;
  const [box, setBox] = useState<Box | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  const next = useCallback(() => (last ? onClose() : onIndex(index + 1)), [last, onClose, onIndex, index]);
  const prev = useCallback(() => index > 0 && onIndex(index - 1), [index, onIndex]);

  // Open the example place if the step asks, wait for the target to appear, bring it into view (under the
  // sticky header) and follow it while the page moves.
  useEffect(() => {
    if (step.action) runAction(step.action);
    let cancelled = false;
    let tries = 0;
    let timer = 0;
    let stop: (() => void) | null = null;

    const attach = () => {
      if (cancelled) return;
      const el = step.target ? findTarget(step.target) : null;
      // On wide screens the map sits beside the panel: highlight both, so the opened place shows on the map.
      const extra = step.with && window.innerWidth >= WIDE ? findTarget(step.with) : null;
      const els = extra ? [el, extra].filter((x): x is HTMLElement => x != null) : el ? [el] : [];
      if (!el) {
        // The panel of a place opened just now renders on the next frames.
        if (step.target && tries++ < 25) timer = window.setTimeout(attach, 80);
        else setBox(null);
        return;
      }
      scrollToTarget(el, els, step.align);
      stop = followBox(els, setBox);
    };
    attach();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stop?.();
    };
  }, [step, runAction]);

  // Place the card next to the highlighted box: below, above, right or left, whichever fits; docked on phones.
  useLayoutEffect(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(360, vw - MARGIN * 2);
    const height = card.current?.offsetHeight ?? 220;
    const clampX = (x: number) => Math.min(Math.max(x, MARGIN), vw - width - MARGIN);
    const clampY = (y: number) => Math.min(Math.max(y, MARGIN), vh - height - MARGIN);

    if (!box) {
      setPos({ top: clampY((vh - height) / 2), left: clampX((vw - width) / 2), width });
      return;
    }
    if (vw < 640) {
      // Docked on phones: on the side the target leaves free. A target taller than the screen shows its top
      // (card below) or, for "end" steps, its bottom (card above).
      const dockTop = box.height > vh * 0.6 ? step.align === "end" : box.top + box.height / 2 > vh / 2;
      setPos({ top: dockTop ? MARGIN : vh - height - MARGIN, left: MARGIN, width });
      return;
    }
    const below = box.top + box.height + GAP;
    const above = box.top - GAP - height;
    if (below + height <= vh - MARGIN) return setPos({ top: below, left: clampX(box.left), width });
    if (above >= MARGIN) return setPos({ top: above, left: clampX(box.left), width });
    // Beside the target, on the roomier side, narrowing the card a little if needed.
    const roomRight = vw - (box.left + box.width) - GAP - MARGIN;
    const roomLeft = box.left - GAP - MARGIN;
    const room = Math.max(roomLeft, roomRight);
    if (room >= 250) {
      const w = Math.min(width, room);
      const left = roomRight >= roomLeft ? box.left + box.width + GAP : box.left - GAP - w;
      return setPos({ top: clampY(box.top), left, width: w });
    }
    setPos({ top: vh - height - MARGIN, left: clampX((vw - width) / 2), width });
  }, [box, index, step.align]);

  useEffect(() => {
    primary.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose]);

  return (
    <>
      {/* Blocks clicks on the page while the tour is open. */}
      <div className="fixed inset-0 z-[60]" aria-hidden="true" />
      {box ? <Spotlight box={box} /> : <div aria-hidden="true" className={cn(DIM, "inset-0")} />}
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={cn(
          "fixed z-[63] rounded-[14px] bg-[#fafaf9] p-4 text-[#1b1b1f] shadow-[0_16px_48px_rgba(0,0,0,0.45)] transition-[top,left] duration-300 ease-out",
          !pos && "invisible",
        )}
        style={pos ?? { top: 0, left: 0, width: 360 }}
      >
        <div className="mb-3 flex gap-1" aria-hidden="true">
          {steps.map((_, i) => (
            <i
              key={i}
              className={cn(
                "block h-1.5 rounded-full transition-all",
                i === index ? "w-5 bg-[#3b82f6]" : i < index ? "w-1.5 bg-[#93b9f5]" : "w-1.5 bg-[#d9dde3]",
              )}
            />
          ))}
        </div>
        <p className="sr-only">
          Passo {index + 1} de {steps.length}
        </p>
        <h2 id="tour-title" className="mb-1.5 text-[16px] font-semibold text-[#0b0b0c]">
          {title}
        </h2>
        <div
          id="tour-body"
          className="text-[13.5px] leading-[1.55] text-[#3f3f46] [&_b]:font-semibold [&_b]:text-[#0b0b0c]"
        >
          {body}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="mr-auto px-1 py-1.5 text-[13px] text-[#52525b] hover:text-black"
          >
            {last ? "Fechar" : "Pular tour"}
          </button>
          {index > 0 && (
            <button
              type="button"
              onClick={prev}
              className="rounded-full bg-[#eef0f3] px-4 py-[7px] text-[13px] font-medium text-[#1b1b1f] hover:bg-[#e3e6ea]"
            >
              Voltar
            </button>
          )}
          <button
            ref={primary}
            type="button"
            onClick={next}
            className="rounded-full bg-[#0b0b0c] px-4 py-[7px] text-[13px] font-semibold text-white hover:bg-black"
          >
            {last ? "Concluir" : index === 0 ? "Começar" : "Próximo"}
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * Everything but the target goes dark, blurred and desaturated: on a dark page, dimming alone barely
 * separates the target from the rest. Four panels around the target, so the target itself stays untouched.
 */
const DIM =
  "pointer-events-none fixed z-[61] bg-[rgba(3,3,5,0.82)] backdrop-blur-[3px] backdrop-saturate-[0.35] transition-all duration-300 ease-out";

function Spotlight({ box }: { box: Box }) {
  const bottom = box.top + box.height;
  const right = box.left + box.width;
  return (
    <div aria-hidden="true">
      <div className={DIM} style={{ top: 0, left: 0, right: 0, height: Math.max(0, box.top) }} />
      <div className={DIM} style={{ top: bottom, left: 0, right: 0, bottom: 0 }} />
      <div className={DIM} style={{ top: box.top, left: 0, width: Math.max(0, box.left), height: box.height }} />
      <div className={DIM} style={{ top: box.top, left: right, right: 0, height: box.height }} />
      {/* A blue edge with a soft glow that pulses, so the eye finds the target at once. */}
      <div
        className="tour-ring pointer-events-none fixed z-[62] rounded-[12px] transition-all duration-300 ease-out"
        style={box}
      />
    </div>
  );
}

/** Scrolls the page so the target sits under the sticky header; "end" shows the bottom of a tall target. */
function scrollToTarget(el: HTMLElement, all: HTMLElement[], align: TourStep["align"]) {
  if (align === "end") {
    // A panel with its own scroll (wide screens) goes to its bottom first.
    const inner =
      el.scrollHeight > el.clientHeight + 4 ? el : el.querySelector<HTMLElement>(".overflow-auto, .overflow-y-auto");
    inner?.scrollTo({ top: inner.scrollHeight, behavior: "smooth" });
  }
  const r = unionRect(all);
  const vh = window.innerHeight;
  const y =
    r.height > vh - 200
      ? align === "end"
        ? r.bottom + window.scrollY - vh + 24
        : r.top + window.scrollY - 90
      : r.top + window.scrollY - Math.max(90, (vh - r.height) / 2);
  window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
}

/** Keeps the highlight on the element while the page scrolls or the element resizes. Returns the cleanup. */
function followBox(els: HTMLElement[], setBox: (b: Box) => void): () => void {
  let frame = 0;
  const measure = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const b = unionRect(els);
      setBox({ top: b.top - PAD, left: b.left - PAD, width: b.width + PAD * 2, height: b.height + PAD * 2 });
    });
  };
  measure();
  window.addEventListener("scroll", measure, { passive: true });
  window.addEventListener("resize", measure);
  const observer = new ResizeObserver(measure);
  for (const el of els) observer.observe(el);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", measure);
    window.removeEventListener("resize", measure);
    observer.disconnect();
  };
}

/** The smallest rectangle around all the elements, in viewport coordinates. */
function unionRect(els: HTMLElement[]): { top: number; left: number; bottom: number; width: number; height: number } {
  const rects = els.map((e) => e.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top));
  const left = Math.min(...rects.map((r) => r.left));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const right = Math.max(...rects.map((r) => r.right));
  return { top, left, bottom, width: right - left, height: bottom - top };
}
