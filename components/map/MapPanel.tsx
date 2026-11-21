"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BASE_PATH, COLORS, STATE_NAME } from "@/lib/constants";
import { fillFor, MAP_MODES, type MapMode } from "@/lib/colors";
import { fmt } from "@/lib/format";
import { buildGeo, easeOut, fitBox, type GeoData, type MunTopology, type ViewT } from "@/lib/mapGeo";
import { useScenario } from "../ScenarioContext";
import { useView } from "../ViewContext";
import { CitySearch } from "./CitySearch";
import { Legend } from "./Legend";
import { StateTooltip, Tooltip, type TipState } from "./Tooltip";

type Hover = { kind: "state"; uf: string } | { kind: "city"; id: number } | null;
type Size = { w: number; h: number };

const DIM = "rgba(11,11,12,.74)";

/** Greedy label placement: biggest cities first, skip any label that would overlap one already placed. */
function placeCityLabels<T extends { m: { nome: string }; xy: [number, number] }>(items: T[]): T[] {
  const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const out: T[] = [];
  for (const it of items) {
    const [x, y] = it.xy;
    const box = { x0: x - 6, y0: y - 9, x1: x + 12 + it.m.nome.length * 6.6, y1: y + 9 };
    if (placed.some((p) => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0)) continue;
    placed.push(box);
    out.push(it);
  }
  return out;
}
const MAX_ZOOM = 40;
const CITY_LABELS = 8;

/**
 * Canvas map (two layers: base fills + an overlay for hover/selection outlines).
 * Brazil level: hover outlines a state, click opens it. State level: other states are
 * dimmed, municipalities of the open state react to hover and click.
 */
export function MapPanel() {
  const { municipalities, byId, stats, applied } = useScenario();
  const { focus, selectState, selectCity, back, clearFocus } = useView();

  const wrapRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overRef = useRef<HTMLCanvasElement>(null);
  const hitCtx = useRef<CanvasRenderingContext2D | null>(null);

  const [geo, setGeo] = useState<GeoData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [mode, setMode] = useState<MapMode>("res");
  const [size, setSize] = useState<Size>({ w: 0, h: 0 });
  const [hover, setHover] = useState<Hover>(null);
  const [tip, setTip] = useState<TipState>(null);
  const [view, setViewState] = useState<ViewT>({ k: 1, tx: 0, ty: 0 });
  const [dragging, setDragging] = useState(false);

  const viewRef = useRef<ViewT>(view);
  const animRef = useRef<number | null>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  // ---------- data ----------
  useEffect(() => {
    let alive = true;
    fetch(`${BASE_PATH}/data/br_mun.topo.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<MunTopology>;
      })
      .then((t) => alive && setGeo(buildGeo(t)))
      .catch(() => alive && setLoadError(true));
    hitCtx.current = document.createElement("canvas").getContext("2d");
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** One Path2D per fill color, so a frame is a handful of fills instead of 5.571. */
  const batches = useMemo(() => {
    if (!geo) return [] as [string, Path2D][];
    const map = new Map<string, Path2D>();
    for (const g of geo.muns) {
      const m = byId.get(g.id);
      const c = m ? fillFor(mode, m, applied) : COLORS.noData;
      let p = map.get(c);
      if (!p) map.set(c, (p = new Path2D()));
      p.addPath(g.path);
    }
    return [...map.entries()];
  }, [geo, byId, mode, applied]);

  const home = useMemo<ViewT | null>(() => (geo && size.w ? fitBox(geo.bbox, size.w, size.h, 18) : null), [geo, size]);

  // ---------- drawing ----------
  const prep = (c: HTMLCanvasElement | null) => {
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(size.w * dpr);
    const ph = Math.round(size.h * dpr);
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    const v = viewRef.current;
    ctx.setTransform(v.k * dpr, 0, 0, v.k * dpr, v.tx * dpr, v.ty * dpr);
    ctx.lineJoin = "round";
    return { ctx, px: (n: number) => n / v.k };
  };

  const scene = useRef({ geo, batches, focusUf: focus.uf, hover, cityId: focus.cityId });
  scene.current = { geo, batches, focusUf: focus.uf, hover, cityId: focus.cityId };

  const drawBase = useCallback(() => {
    const { geo, batches, focusUf } = scene.current;
    const r = prep(baseRef.current);
    if (!r || !geo) return;
    const { ctx, px } = r;
    for (const [color, p] of batches) {
      ctx.fillStyle = color;
      ctx.fill(p);
    }
    ctx.strokeStyle = "rgba(11,11,12,.42)";
    ctx.lineWidth = px(viewRef.current.k > 40 ? 0.6 : 0.35);
    ctx.stroke(geo.munBorders);
    if (focusUf) {
      ctx.fillStyle = DIM;
      for (const st of geo.states) if (st.uf !== focusUf) ctx.fill(st.path);
    }
    ctx.strokeStyle = "#0b0b0c";
    ctx.lineWidth = px(1.1);
    ctx.stroke(geo.stateBorders);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  const drawOverlay = useCallback(() => {
    const { geo, focusUf, hover, cityId } = scene.current;
    const r = prep(overRef.current);
    if (!r || !geo) return;
    const { ctx, px } = r;
    if (focusUf) {
      const st = geo.stateByUf.get(focusUf);
      if (st) {
        ctx.strokeStyle = "rgba(250,250,249,.9)";
        ctx.lineWidth = px(1.6);
        ctx.stroke(st.path);
      }
    }
    if (hover?.kind === "state" && hover.uf !== focusUf) {
      const st = geo.stateByUf.get(hover.uf);
      if (st) {
        ctx.strokeStyle = "#fafaf9";
        ctx.lineWidth = px(2);
        ctx.stroke(st.path);
      }
    }
    if (hover?.kind === "city" && hover.id !== cityId) {
      const m = geo.munById.get(hover.id);
      if (m) {
        ctx.strokeStyle = "#fafaf9";
        ctx.lineWidth = px(1.8);
        ctx.stroke(m.path);
      }
    }
    if (cityId != null) {
      const m = geo.munById.get(cityId);
      if (m) {
        ctx.fillStyle = "rgba(250,250,249,.22)";
        ctx.fill(m.path);
        ctx.strokeStyle = "#fafaf9";
        ctx.lineWidth = px(2.4);
        ctx.stroke(m.path);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  useEffect(() => {
    drawBase();
    drawOverlay();
  }, [drawBase, drawOverlay, batches, focus.uf, view]);

  useEffect(() => {
    drawOverlay();
  }, [drawOverlay, hover, focus.cityId]);

  // ---------- view ----------
  const applyView = useCallback(
    (v: ViewT) => {
      viewRef.current = v;
      setViewState(v);
    },
    [],
  );

  const animateTo = useCallback(
    (target: ViewT, ms = 560) => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      const from = viewRef.current;
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        const e = easeOut(t);
        // log-scale interpolation of k so zooming feels even
        const k = from.k * Math.pow(target.k / from.k, e);
        applyView({ k, tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e });
        animRef.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      animRef.current = requestAnimationFrame(step);
    },
    [applyView],
  );

  const targetFor = useCallback(
    (uf: string | null): ViewT | null => {
      if (!geo || !home) return null;
      const st = uf ? geo.stateByUf.get(uf) : null;
      return st ? fitBox(st.bbox, size.w, size.h, 36, home.k * 14) : home;
    },
    [geo, home, size],
  );

  // Fit on first load and on resize (keeping the current focus).
  useEffect(() => {
    const t = targetFor(scene.current.focusUf);
    if (t) applyView(t);
  }, [targetFor, applyView]);

  // Fly to the focused state (or back to Brazil) whenever the focus changes.
  useEffect(() => {
    const t = targetFor(focus.uf);
    if (t) animateTo(t);
    setTip(null);
    setHover(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.nonce]);

  const clampK = (k: number) => (home ? Math.max(home.k, Math.min(home.k * MAX_ZOOM, k)) : k);

  const zoomAt = useCallback(
    (f: number, sx: number, sy: number, animate: boolean) => {
      if (!home) return;
      const v = viewRef.current;
      const k = clampK(v.k * f);
      const r = k / v.k;
      const next = k <= home.k * 1.0001 ? home : { k, tx: sx - (sx - v.tx) * r, ty: sy - (sy - v.ty) * r };
      if (animate) animateTo(next, 300);
      else applyView(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [home, animateTo, applyView],
  );

  // ---------- hit testing ----------
  const toLocal = (clientX: number, clientY: number): [number, number] => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? [clientX - r.left, clientY - r.top] : [0, 0];
  };

  const toBase = (sx: number, sy: number): [number, number] => {
    const v = viewRef.current;
    return [(sx - v.tx) / v.k, (sy - v.ty) / v.k];
  };

  const stateAt = (bx: number, by: number): string | null => {
    const ctx = hitCtx.current;
    if (!geo || !ctx) return null;
    for (const st of geo.states) {
      const [x0, y0, x1, y1] = st.bbox;
      if (bx < x0 || bx > x1 || by < y0 || by > y1) continue;
      if (ctx.isPointInPath(st.path, bx, by)) return st.uf;
    }
    return null;
  };

  const cityAt = (bx: number, by: number, uf: string): number | null => {
    const ctx = hitCtx.current;
    if (!geo || !ctx) return null;
    for (const m of geo.munsByUf.get(uf) ?? []) {
      const [x0, y0, x1, y1] = m.bbox;
      if (bx < x0 || bx > x1 || by < y0 || by > y1) continue;
      if (ctx.isPointInPath(m.path, bx, by)) return m.id;
    }
    return null;
  };

  // ---------- input ----------
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [sx, sy] = toLocal(e.clientX, e.clientY);
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      zoomAt(Math.exp(-dy * 0.0022), sx, sy, false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (focus.uf || focus.cityId != null)) back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, focus.uf, focus.cityId]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const v = viewRef.current;
    dragRef.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
      if (d.moved && home && viewRef.current.k > home.k * 1.001) {
        if (!dragging) setDragging(true);
        if (animRef.current) cancelAnimationFrame(animRef.current);
        applyView({ ...viewRef.current, tx: d.tx + dx, ty: d.ty + dy });
        setTip(null);
        return;
      }
    }
    if (e.pointerType === "touch") return;
    const [bx, by] = toBase(...toLocal(e.clientX, e.clientY));
    if (focus.uf) {
      const id = cityAt(bx, by, focus.uf);
      if (id != null) {
        setHover({ kind: "city", id });
        setTip({ kind: "city", id, x: e.clientX, y: e.clientY, pinned: false });
        return;
      }
    }
    const uf = stateAt(bx, by);
    if (uf && uf !== focus.uf) {
      setHover({ kind: "state", uf });
      setTip({ kind: "state", uf, x: e.clientX, y: e.clientY, pinned: false });
    } else {
      setHover(null);
      setTip(null);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (!d || d.moved) return;
    const [bx, by] = toBase(...toLocal(e.clientX, e.clientY));
    if (focus.uf) {
      const id = cityAt(bx, by, focus.uf);
      if (id != null) return selectCity(id, focus.uf);
    }
    const uf = stateAt(bx, by);
    if (uf) selectState(uf);
    else if (focus.uf) clearFocus();
  };

  const onLeave = () => {
    setHover(null);
    setTip(null);
  };

  // ---------- overlays (HTML) ----------
  const toScreen = (x: number, y: number): [number, number] => [x * view.k + view.tx, y * view.k + view.ty];
  const passByUf = useMemo(() => new Map(stats.byUf.map((u) => [u.key, u])), [stats.byUf]);

  const stateLabels =
    geo && !focus.uf
      ? geo.states.map((st) => {
          const [x, y] = toScreen(st.lx, st.ly);
          const u = passByUf.get(st.uf);
          return (
            <span
              key={st.uf}
              className={`mk lbl${hover?.kind === "state" && hover.uf === st.uf ? " on" : ""}`}
              style={{ left: x, top: y }}
              aria-hidden="true"
            >
              <b>{st.uf}</b>
              <span className="num">
                <i style={{ background: u && u.pass > 0 ? COLORS.yes : COLORS.no }} />
                {u ? fmt(u.pass) : "0"}
              </span>
            </span>
          );
        })
      : null;

  const cityLabels = useMemo(() => {
    if (!geo || !focus.uf) return [];
    return municipalities
      .filter((m) => m.uf === focus.uf)
      .sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0))
      .slice(0, CITY_LABELS)
      .map((m) => ({ m, g: geo.munById.get(m.id) }))
      .filter((x) => x.g);
  }, [geo, focus.uf, municipalities]);

  const tipCity = tip?.kind === "city" ? byId.get(tip.id) ?? null : null;
  const focusName = focus.uf ? STATE_NAME[focus.uf] : null;

  return (
    <section className="card mapcard" aria-label="Mapa">
      <div className="modes" role="group" aria-label="Camada do mapa">
        {MAP_MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      <div
        className="mapwrap"
        ref={wrapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onLeave}
        style={{ cursor: dragging ? "grabbing" : hover ? "pointer" : "default" }}
      >
        <canvas
          ref={baseRef}
          className="map"
          role="img"
          aria-label={
            focusName
              ? `Mapa de ${focusName} com os municípios coloridos pelo critério selecionado`
              : "Mapa do Brasil com os municípios coloridos pelo critério selecionado"
          }
        />
        <canvas ref={overRef} className="map hov" aria-hidden="true" />

        <div className="marks" style={{ opacity: geo ? 1 : 0 }}>
          {stateLabels}
          {placeCityLabels(cityLabels.map(({ m, g }) => ({ m, xy: toScreen(g!.cx, g!.cy) }))).map(({ m, xy }) => (
            <span key={m.id} className="mk city" style={{ left: xy[0], top: xy[1] }} aria-hidden="true">
              <i />
              {m.nome}
            </span>
          ))}
        </div>

        {focusName && (
          <button type="button" className="crumb" onClick={clearFocus}>
            ‹ Brasil <span>/ {focusName}</span>
          </button>
        )}

        {!geo && (
          <p className="mapstatus">{loadError ? "Não foi possível carregar o mapa. Recarregue a página." : "Carregando mapa…"}</p>
        )}
        <Legend mode={mode} stats={stats} criteria={applied} />
        <div className="zoom">
          <button type="button" aria-label="Aproximar" onClick={() => zoomAt(1.6, size.w / 2, size.h / 2, true)}>
            +
          </button>
          <button type="button" aria-label="Afastar" onClick={() => zoomAt(1 / 1.6, size.w / 2, size.h / 2, true)}>
            −
          </button>
          <button type="button" aria-label="Ver o Brasil inteiro" title="Ver o Brasil inteiro" onClick={clearFocus}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>
      </div>

      <CitySearch municipalities={municipalities} onPick={(m) => selectCity(m.id, m.uf)} />
      {tip?.kind === "city" && <Tooltip tip={tip} city={tipCity} criteria={applied} />}
      {tip?.kind === "state" && <StateTooltip tip={tip} municipalities={municipalities} />}
    </section>
  );
}
