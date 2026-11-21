"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { easeOut } from "@/lib/mapGeo";

/** Pan and zoom of an SVG drawing: content = translate(x, y) scale(k), in viewBox units. */
export type SvgView = { k: number; x: number; y: number };

const IDENTITY: SvgView = { k: 1, x: 0, y: 0 };
const MAX_ZOOM = 12;
/** Pointer movement (px) that turns a click into a drag. */
const DRAG_THRESHOLD = 4;

/**
 * Wheel zoom around the pointer, drag to pan, and animated zoom to a box. The view is clamped so
 * the drawing always covers the viewport. `onClick` receives the clicked element when the pointer
 * did not move (a drag is never a click).
 */
export function useSvgZoom(
  svgRef: RefObject<SVGSVGElement | null>,
  width: number,
  height: number,
  onClick: (target: Element) => void,
) {
  const [view, setView] = useState<SvgView>(IDENTITY);
  const [dragging, setDragging] = useState(false);
  const viewRef = useRef(view);
  const animation = useRef<number | null>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const clamp = useCallback(
    ({ k, x, y }: SvgView): SvgView => {
      const kk = Math.max(1, Math.min(MAX_ZOOM, k));
      return {
        k: kk,
        x: Math.max(width - width * kk, Math.min(0, x)),
        y: Math.max(height - height * kk, Math.min(0, y)),
      };
    },
    [width, height],
  );

  const apply = useCallback(
    (v: SvgView) => {
      const next = clamp(v);
      viewRef.current = next;
      setView(next);
    },
    [clamp],
  );

  const animateTo = useCallback(
    (target: SvgView, durationMs = 450) => {
      if (animation.current) cancelAnimationFrame(animation.current);
      const from = viewRef.current;
      const to = clamp(target);
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const e = easeOut(t);
        // Scale on a log axis so the zoom feels even.
        const k = from.k * Math.pow(to.k / from.k, e);
        apply({ k, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
        animation.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      animation.current = requestAnimationFrame(step);
    },
    [apply, clamp],
  );

  /** Client (screen) coordinates -> viewBox coordinates. */
  const toViewBox = useCallback(
    (clientX: number, clientY: number): [number, number] => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r) return [0, 0];
      return [((clientX - r.left) / r.width) * width, ((clientY - r.top) / r.height) * height];
    },
    [svgRef, width, height],
  );

  /** Zoom by `factor` keeping the viewBox point (px, py) still. */
  const zoomAround = useCallback(
    (factor: number, px: number, py: number, animate: boolean) => {
      const v = viewRef.current;
      const k = Math.max(1, Math.min(MAX_ZOOM, v.k * factor));
      const ratio = k / v.k;
      const next = { k, x: px - (px - v.x) * ratio, y: py - (py - v.y) * ratio };
      if (animate) animateTo(next, 300);
      else apply(next);
    },
    [animateTo, apply],
  );

  const zoomIn = () => zoomAround(1.8, width / 2, height / 2, true);
  const zoomOut = () => zoomAround(1 / 1.8, width / 2, height / 2, true);
  const reset = () => animateTo(IDENTITY);

  /** Frames a box (viewBox units) with some margin. */
  const zoomToBox = useCallback(
    ([x0, y0, x1, y1]: [number, number, number, number], maxK = 6) => {
      const pad = 0.15;
      const k = Math.min(maxK, width / ((x1 - x0) * (1 + 2 * pad)), height / ((y1 - y0) * (1 + 2 * pad)));
      animateTo({ k, x: width / 2 - ((x0 + x1) / 2) * k, y: height / 2 - ((y0 + y1) / 2) * k });
    },
    [animateTo, width, height],
  );

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [px, py] = toViewBox(e.clientX, e.clientY);
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY; // lines -> pixels
      zoomAround(Math.exp(-dy * 0.0022), px, py, false);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [svgRef, toViewBox, zoomAround]);

  const pointerHandlers = {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
      if (e.button !== 0) return;
      const v = viewRef.current;
      drag.current = { px: e.clientX, py: e.clientY, x: v.x, y: v.y, moved: false };
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      const d = drag.current;
      if (!d) return false;
      if (Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) > DRAG_THRESHOLD) d.moved = true;
      if (!d.moved || viewRef.current.k <= 1.001) return false;
      if (!dragging) {
        setDragging(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      if (animation.current) cancelAnimationFrame(animation.current);
      const r = e.currentTarget.getBoundingClientRect();
      const scale = width / r.width; // screen px -> viewBox units
      apply({ ...viewRef.current, x: d.x + (e.clientX - d.px) * scale, y: d.y + (e.clientY - d.py) * scale });
      return true; // the move was a pan
    },
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => {
      const d = drag.current;
      drag.current = null;
      setDragging(false);
      if (d && !d.moved) onClick(e.target as Element);
    },
  };

  return { view, dragging, zoomIn, zoomOut, reset, zoomToBox, pointerHandlers };
}
