"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { drawBase, drawOverlay, type FillBatches, type MapHover } from "@/lib/mapDraw";
import { buildGeo, cityAt, easeOut, fitBox, stateAt, type GeoData, type MunTopology, type ViewT } from "@/lib/mapGeo";
import { MapLabels } from "./MapLabels";

/**
 * The interactive canvas map shared by the criteria map and the shows map: geometry loading, framing,
 * zoom, pan and picking. Each map supplies its own fills, focus and what happens on hover and click.
 */

/** Zoom limit relative to the whole-country view. */
const MAX_ZOOM = 40;
/** A state is framed at most this many times closer than the whole country. */
const MAX_STATE_ZOOM = 14;
/** Pointer movement (px) that turns a click into a drag. */
const DRAG_THRESHOLD = 4;

/* ---------- geometry: loaded once per page, shared by every map ---------- */

let geometryPromise: Promise<GeoData> | null = null;

export function useMapGeometry() {
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    geometryPromise ??= fetch(`${BASE_PATH}/data/br_mun.topo.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<MunTopology>;
      })
      .then(buildGeo);
    geometryPromise
      .then((g) => alive && setGeo(g))
      .catch(() => {
        geometryPromise = null;
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { geo, failed };
}

function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/* ---------- the hook ---------- */

export type MapFocus = { uf: string | null; cityId: number | null; nonce: number };

type Options = {
  geo: GeoData | null;
  fills: FillBatches;
  focus: MapFocus;
  /** Pointer over a state or city (null when over nothing or when it leaves). Not called on touch. */
  onHover: (target: MapHover, clientX: number, clientY: number) => void;
  /** Click (not drag) on a state, a city of the open state, or the sea (null). */
  onSelect: (target: MapHover) => void;
  /** Esc with a state open. */
  onBack: () => void;
};

export function useCanvasMap({ geo, fills, focus, onHover, onSelect, onBack }: Options) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseCanvas = useRef<HTMLCanvasElement>(null);
  const overlayCanvas = useRef<HTMLCanvasElement>(null);
  // Scratch context for isPointInPath (hit testing works in base units, untransformed).
  const hitCtx = useRef<CanvasRenderingContext2D | null>(null);

  const size = useElementSize(wrapRef);
  const [hover, setHover] = useState<MapHover>(null);
  const [view, setView] = useState<ViewT>({ k: 1, tx: 0, ty: 0 });
  const [dragging, setDragging] = useState(false);

  // The view also lives in a ref so animations and drags read the latest value without re-subscribing.
  const viewRef = useRef(view);
  const animation = useRef<number | null>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  useEffect(() => {
    hitCtx.current = document.createElement("canvas").getContext("2d");
  }, []);

  /** Whole-country view for the current size. */
  const home = useMemo(() => (geo && size.w ? fitBox(geo.bbox, size.w, size.h, 18) : null), [geo, size]);

  /* drawing */

  useEffect(() => {
    if (geo) drawBase(baseCanvas.current, size, view, geo, fills, focus.uf);
  }, [geo, size, view, fills, focus.uf]);

  useEffect(() => {
    if (geo) drawOverlay(overlayCanvas.current, size, view, geo, focus, hover);
  }, [geo, size, view, focus, hover]);

  /* view: framing, animation, zoom */

  const applyView = useCallback((v: ViewT) => {
    viewRef.current = v;
    setView(v);
  }, []);

  const animateTo = useCallback(
    (target: ViewT, durationMs = 560) => {
      if (animation.current) cancelAnimationFrame(animation.current);
      const from = viewRef.current;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const e = easeOut(t);
        // Interpolate the scale on a log axis so zooming feels even.
        const k = from.k * Math.pow(target.k / from.k, e);
        applyView({ k, tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e });
        animation.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      animation.current = requestAnimationFrame(step);
    },
    [applyView],
  );

  /** View that frames a state, or the whole country when `uf` is null. */
  const frameFor = useCallback(
    (uf: string | null): ViewT | null => {
      if (!geo || !home) return null;
      const st = uf ? geo.stateByUf.get(uf) : null;
      return st ? fitBox(st.bbox, size.w, size.h, 36, home.k * MAX_STATE_ZOOM) : home;
    },
    [geo, home, size],
  );

  // Fit on first load and on resize, keeping the current focus. Reads focus through a ref on purpose:
  // focus changes are animated by the next effect instead.
  const focusUfRef = useRef(focus.uf);
  focusUfRef.current = focus.uf;
  useEffect(() => {
    const frame = frameFor(focusUfRef.current);
    if (frame) applyView(frame);
  }, [frameFor, applyView]);

  // Fly to the focused state (or back to Brazil) on every pick; `nonce` changes even for the same target.
  const onHoverRef = useRef(onHover);
  onHoverRef.current = onHover;
  useEffect(() => {
    const frame = frameFor(focus.uf);
    if (frame) animateTo(frame);
    setHover(null);
    onHoverRef.current(null, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.nonce]);

  const zoomAt = useCallback(
    (factor: number, sx: number, sy: number, animate: boolean) => {
      if (!home) return;
      const v = viewRef.current;
      const k = Math.max(home.k, Math.min(home.k * MAX_ZOOM, v.k * factor));
      const ratio = k / v.k;
      // Zoom around the pointer; fully zoomed out snaps back to the centered country.
      const next = k <= home.k * 1.0001 ? home : { k, tx: sx - (sx - v.tx) * ratio, ty: sy - (sy - v.ty) * ratio };
      if (animate) animateTo(next, 300);
      else applyView(next);
    },
    [home, animateTo, applyView],
  );

  /* pointer → map coordinates */

  const toLocal = (clientX: number, clientY: number): [number, number] => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? [clientX - r.left, clientY - r.top] : [0, 0];
  };

  /** What is under the pointer: a city of the open state, else a state. */
  const pick = (clientX: number, clientY: number): MapHover => {
    const ctx = hitCtx.current;
    if (!geo || !ctx) return null;
    const [sx, sy] = toLocal(clientX, clientY);
    const v = viewRef.current;
    const [x, y] = [(sx - v.tx) / v.k, (sy - v.ty) / v.k];
    if (focus.uf) {
      const id = cityAt(geo, ctx, x, y, focus.uf);
      if (id != null) return { kind: "city", id };
    }
    const uf = stateAt(geo, ctx, x, y);
    return uf ? { kind: "state", uf } : null;
  };

  /* input */

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [sx, sy] = toLocal(e.clientX, e.clientY);
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY; // lines → pixels
      zoomAt(Math.exp(-dy * 0.0022), sx, sy, false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focus.uf) onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack, focus.uf]);

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (e.button !== 0) return;
      const v = viewRef.current;
      drag.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty, moved: false };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const d = drag.current;
      if (d) {
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD) d.moved = true;
        const zoomedIn = home && viewRef.current.k > home.k * 1.001;
        if (d.moved && zoomedIn) {
          setDragging(true);
          if (animation.current) cancelAnimationFrame(animation.current);
          applyView({ ...viewRef.current, tx: d.tx + dx, ty: d.ty + dy });
          onHover(null, 0, 0);
          return;
        }
      }
      if (e.pointerType === "touch") return; // no hover on touch screens

      let target = pick(e.clientX, e.clientY);
      // The open state itself shows no hover; its cities do.
      if (target?.kind === "state" && target.uf === focus.uf) target = null;
      setHover(target);
      onHover(target, e.clientX, e.clientY);
    },
    onPointerUp(e: PointerEvent<HTMLDivElement>) {
      const d = drag.current;
      drag.current = null;
      setDragging(false);
      if (!d || d.moved) return;
      onSelect(pick(e.clientX, e.clientY));
    },
    onPointerLeave() {
      setHover(null);
      onHover(null, 0, 0);
    },
  };

  return {
    wrapRef,
    baseCanvas,
    overlayCanvas,
    size,
    view,
    hover,
    cursor: dragging ? "grabbing" : hover ? "pointer" : "default",
    handlers,
    zoomIn: () => zoomAt(1.6, size.w / 2, size.h / 2, true),
    zoomOut: () => zoomAt(1 / 1.6, size.w / 2, size.h / 2, true),
  };
}

/* ---------- the stage: canvases, labels, back button and zoom controls ---------- */

function ResetIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="mx-auto block">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

const zoomButton = "size-[34px] rounded-full border border-line bg-panel text-[17px]";

export function MapStage({
  map,
  geo,
  failed,
  focusUf,
  focusName,
  onBrazil,
  label,
  className,
  stateDetail,
  children,
}: {
  map: ReturnType<typeof useCanvasMap>;
  geo: GeoData | null;
  failed: boolean;
  focusUf: string | null;
  focusName: string | null;
  /** Back to the whole country (back button and reset control). */
  onBrazil: () => void;
  /** Accessible description of what the map shows. */
  label: string;
  className?: string;
  /** Second line of each state label at the Brazil level (see MapLabels). */
  stateDetail?: (uf: string) => ReactNode;
  /** Overlays such as the legend. */
  children?: ReactNode;
}) {
  return (
    <div
      ref={map.wrapRef}
      {...map.handlers}
      style={{ cursor: map.cursor }}
      className={cn("relative touch-none overflow-hidden rounded-[10px] select-none", className)}
    >
      <canvas ref={map.baseCanvas} role="img" aria-label={label} className="absolute inset-0 block size-full" />
      <canvas
        ref={map.overlayCanvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block size-full"
      />

      {geo && (
        <MapLabels
          geo={geo}
          view={map.view}
          focusUf={focusUf}
          hoveredUf={map.hover?.kind === "state" ? map.hover.uf : null}
          stateDetail={stateDetail}
        />
      )}

      {focusName && (
        <button
          type="button"
          onClick={onBrazil}
          className="absolute top-2 left-2 z-[2] rounded-full border border-line bg-[rgb(14_14_16/0.9)] px-3 py-[5px] text-[12.5px] font-medium"
        >
          ‹ Brasil <span className="text-muted">/ {focusName}</span>
        </button>
      )}

      {!geo && (
        <p className="absolute inset-0 m-0 grid place-items-center text-muted">
          {failed ? "Não foi possível carregar o mapa. Recarregue a página." : "Carregando mapa…"}
        </p>
      )}

      {children}

      <div className="absolute right-2 bottom-2 grid gap-1.5">
        <button type="button" className={zoomButton} aria-label="Aproximar" onClick={map.zoomIn}>
          +
        </button>
        <button type="button" className={zoomButton} aria-label="Afastar" onClick={map.zoomOut}>
          −
        </button>
        <button
          type="button"
          className={zoomButton}
          aria-label="Ver o Brasil inteiro"
          title="Ver o Brasil inteiro"
          onClick={onBrazil}
        >
          <ResetIcon />
        </button>
      </div>
    </div>
  );
}
