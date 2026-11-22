"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { fillFor, MAP_MODES, NO_DATA_COLOR, type MapMode } from "@/lib/colors";
import { BASE_PATH, STATE_NAME } from "@/lib/constants";
import { batchFills, drawBase, drawOverlay, type MapHover } from "@/lib/mapDraw";
import { buildGeo, cityAt, easeOut, fitBox, stateAt, type GeoData, type MunTopology, type ViewT } from "@/lib/mapGeo";
import { useScenario } from "../ScenarioContext";
import { cardClass, ToggleGroup } from "../ui";
import { useView } from "../ViewContext";
import { CitySearch } from "./CitySearch";
import { FocusSummary } from "./FocusSummary";
import { Legend } from "./Legend";
import { MapLabels } from "./MapLabels";
import { StateTooltip, Tooltip, type TipState } from "./Tooltip";

/** Zoom limit relative to the whole-country view. */
const MAX_ZOOM = 40;
/** A state is framed at most this many times closer than the whole country. */
const MAX_STATE_ZOOM = 14;
/** Pointer movement (px) that turns a click into a drag. */
const DRAG_THRESHOLD = 4;

/** Loads the municipal mesh once and builds the canvas geometry. */
function useMapGeometry() {
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`${BASE_PATH}/data/br_mun.topo.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<MunTopology>;
      })
      .then((topology) => alive && setGeo(buildGeo(topology)))
      .catch(() => alive && setFailed(true));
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

function ResetIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="mx-auto block">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

const zoomButton = "size-[34px] rounded-full border border-line bg-panel text-[17px]";

/**
 * The map. At the Brazil level, hovering outlines a state and clicking opens it. With a state
 * open, the other states are dimmed and its municipalities react to hover and click.
 * Wheel and +/− zoom, drag pans, Esc goes back one level.
 */
export function MapPanel() {
  const { municipalities, byId, stats, applied } = useScenario();
  const { focus, selectState, selectCity, back, clearFocus } = useView();

  const wrapRef = useRef<HTMLDivElement>(null);
  const baseCanvas = useRef<HTMLCanvasElement>(null);
  const overlayCanvas = useRef<HTMLCanvasElement>(null);
  // Scratch context for isPointInPath (hit testing works in base units, untransformed).
  const hitCtx = useRef<CanvasRenderingContext2D | null>(null);

  const { geo, failed } = useMapGeometry();
  const size = useElementSize(wrapRef);
  const [mode, setMode] = useState<MapMode>("res");
  const [hover, setHover] = useState<MapHover>(null);
  const [tip, setTip] = useState<TipState>(null);
  const [view, setView] = useState<ViewT>({ k: 1, tx: 0, ty: 0 });
  const [dragging, setDragging] = useState(false);

  // The view also lives in a ref so animations and drags read the latest value without re-subscribing.
  const viewRef = useRef(view);
  const animation = useRef<number | null>(null);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  useEffect(() => {
    hitCtx.current = document.createElement("canvas").getContext("2d");
  }, []);

  const fills = useMemo(() => {
    if (!geo) return [];
    return batchFills(geo, (id) => {
      const m = byId.get(id);
      return m ? fillFor(mode, m, applied) : NO_DATA_COLOR;
    });
  }, [geo, byId, mode, applied]);

  /** Whole-country view for the current size. */
  const home = useMemo(() => (geo && size.w ? fitBox(geo.bbox, size.w, size.h, 18) : null), [geo, size]);

  /* ---------- drawing ---------- */

  useEffect(() => {
    if (!geo) return;
    drawBase(baseCanvas.current, size, view, geo, fills, focus.uf);
  }, [geo, size, view, fills, focus.uf]);

  useEffect(() => {
    if (!geo) return;
    drawOverlay(overlayCanvas.current, size, view, geo, focus, hover);
  }, [geo, size, view, focus, hover]);

  /* ---------- view: framing, animation, zoom ---------- */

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
  useEffect(() => {
    const frame = frameFor(focus.uf);
    if (frame) animateTo(frame);
    setTip(null);
    setHover(null);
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

  /* ---------- pointer → map coordinates ---------- */

  const toLocal = (clientX: number, clientY: number): [number, number] => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? [clientX - r.left, clientY - r.top] : [0, 0];
  };

  const toBase = (clientX: number, clientY: number): [number, number] => {
    const [sx, sy] = toLocal(clientX, clientY);
    const v = viewRef.current;
    return [(sx - v.tx) / v.k, (sy - v.ty) / v.k];
  };

  /** What is under the pointer: a city of the open state, else a state. */
  const pick = (clientX: number, clientY: number): MapHover => {
    const ctx = hitCtx.current;
    if (!geo || !ctx) return null;
    const [x, y] = toBase(clientX, clientY);
    if (focus.uf) {
      const id = cityAt(geo, ctx, x, y, focus.uf);
      if (id != null) return { kind: "city", id };
    }
    const uf = stateAt(geo, ctx, x, y);
    return uf ? { kind: "state", uf } : null;
  };

  /* ---------- input ---------- */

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
      if (e.key === "Escape" && focus.uf) back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, focus.uf]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const v = viewRef.current;
    drag.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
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
        setTip(null);
        return;
      }
    }
    if (e.pointerType === "touch") return; // no hover on touch screens

    const target = pick(e.clientX, e.clientY);
    // The open state itself shows no hover; its cities do.
    if (target?.kind === "state" && target.uf === focus.uf) {
      setHover(null);
      setTip(null);
      return;
    }
    setHover(target);
    if (target?.kind === "city") setTip({ kind: "city", id: target.id, x: e.clientX, y: e.clientY });
    else if (target?.kind === "state") setTip({ kind: "state", uf: target.uf, x: e.clientX, y: e.clientY });
    else setTip(null);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d || d.moved) return;

    const target = pick(e.clientX, e.clientY);
    if (target?.kind === "city" && focus.uf) selectCity(target.id, focus.uf);
    else if (target?.kind === "state") selectState(target.uf);
    else if (focus.uf) clearFocus(); // click on the sea: back to Brazil
  };

  const onPointerLeave = () => {
    setHover(null);
    setTip(null);
  };

  const focusName = focus.uf ? STATE_NAME[focus.uf] : null;
  const cursor = dragging ? "grabbing" : hover ? "pointer" : "default";

  return (
    <section
      aria-label="Mapa"
      className={cn(
        cardClass,
        "-order-1 col-span-full flex min-h-[480px] flex-col p-3 sm:min-h-[640px] xl:order-none xl:col-span-1",
      )}
    >
      <ToggleGroup label="Camada do mapa" options={MAP_MODES} value={mode} onChange={setMode} />

      <div
        ref={wrapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
        style={{ cursor }}
        className="relative mt-2.5 min-h-[400px] flex-1 touch-none overflow-hidden rounded-[10px] select-none sm:min-h-[520px]"
      >
        <canvas
          ref={baseCanvas}
          role="img"
          aria-label={`Mapa ${focusName ? `de ${focusName}` : "do Brasil"} com os municípios coloridos pelo critério selecionado`}
          className="absolute inset-0 block size-full"
        />
        <canvas
          ref={overlayCanvas}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block size-full"
        />

        {geo && (
          <MapLabels geo={geo} view={view} focusUf={focus.uf} hoveredUf={hover?.kind === "state" ? hover.uf : null} />
        )}

        {focusName && (
          <button
            type="button"
            onClick={clearFocus}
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

        <Legend mode={mode} stats={stats} criteria={applied} />

        <div className="absolute right-2 bottom-2 grid gap-1.5">
          <button
            type="button"
            className={zoomButton}
            aria-label="Aproximar"
            onClick={() => zoomAt(1.6, size.w / 2, size.h / 2, true)}
          >
            +
          </button>
          <button
            type="button"
            className={zoomButton}
            aria-label="Afastar"
            onClick={() => zoomAt(1 / 1.6, size.w / 2, size.h / 2, true)}
          >
            −
          </button>
          <button
            type="button"
            className={zoomButton}
            aria-label="Ver o Brasil inteiro"
            title="Ver o Brasil inteiro"
            onClick={clearFocus}
          >
            <ResetIcon />
          </button>
        </div>
      </div>

      <FocusSummary />
      <CitySearch municipalities={municipalities} onPick={(m) => selectCity(m.id, m.uf)} />

      {tip?.kind === "city" && <Tooltip tip={tip} city={byId.get(tip.id) ?? null} criteria={applied} />}
      {tip?.kind === "state" && <StateTooltip tip={tip} municipalities={municipalities} />}
    </section>
  );
}
