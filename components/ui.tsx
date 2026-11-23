/**
 * Small building blocks shared by the dashboard. They keep the Tailwind class lists in one
 * place, so the feature components read as layout and content.
 */
import { cn } from "@/lib/cn";
import type { ComponentProps, ReactNode } from "react";

/* ---------- containers ---------- */

export const cardClass = "rounded-[14px] border border-line bg-panel p-4";

export function CardTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-0.5 text-[15px] font-semibold">
      {children}
    </h2>
  );
}

export function Hint({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn("mb-3 text-xs text-muted", className)}>{children}</p>;
}

/** Small uppercase line above a section title. */
export function Kicker({
  tone,
  children,
}: {
  tone: "yes" | "no" | "alert" | "world" | "manifest" | "shows";
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-2.5 text-xs font-semibold tracking-[0.08em] uppercase",
        {
          yes: "text-yes",
          no: "text-no",
          alert: "text-alert",
          world: "text-world",
          manifest: "text-manifest",
          shows: "text-shows",
        }[tone],
      )}
    >
      {children}
    </div>
  );
}

/* ---------- buttons ---------- */

const pillBase =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-panel font-medium no-underline hover:border-line-strong disabled:opacity-40";

const pillSizes = {
  sm: "px-2.5 py-1 text-xs",
  md: "px-[13px] py-1.5 text-[13px]",
};

export function pillClass(size: keyof typeof pillSizes = "md", className?: string) {
  return cn(pillBase, pillSizes[size], className);
}

export function Pill({
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { size?: keyof typeof pillSizes }) {
  return <button type="button" className={pillClass(size, className)} {...props} />;
}

/** Round icon button (close, previous, next). */
export function IconButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn("grid size-7 place-items-center rounded-full text-[15px] text-ink hover:bg-line", className)}
      {...props}
    />
  );
}

/** "‹ Brasil" style back button. */
export function BackButton(props: ComponentProps<"button">) {
  return (
    <button type="button" className="rounded-full bg-raised px-2.5 py-1 text-xs text-ink hover:bg-line" {...props} />
  );
}

/** A row of toggle buttons where one is pressed (tabs, map layers, Municípios/Estados). */
export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  variant = "plain",
}: {
  label: string;
  options: { id: T; label: string }[];
  /** Pressed option, or null when none is. */
  value: T | null;
  onChange: (id: T) => void;
  /** "plain": buttons on the card; "boxed": buttons inside a rounded track. */
  variant?: "plain" | "boxed";
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex flex-wrap gap-1",
        variant === "boxed" && "flex-nowrap rounded-full border border-line bg-panel p-0.5",
      )}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-full border border-transparent text-muted aria-pressed:bg-[#2a2a2e] aria-pressed:text-ink",
            variant === "boxed" ? "px-2.5 py-1 text-xs" : "px-[11px] py-[5px] text-[13px]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- status ---------- */

type Tone = "yes" | "no" | "neutral";

const toneText: Record<Tone, string> = { yes: "text-yes", no: "text-no", neutral: "text-muted" };
const toneBg: Record<Tone, string> = { yes: "bg-yes/20", no: "bg-no/20", neutral: "bg-[#2a2a2e]" };

/** Small rounded label: "Passa", "Barrada". */
export function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-[3px] text-[11px] font-semibold whitespace-nowrap",
        toneBg[tone],
        toneText[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Round ✓ / ✕ / – mark. */
export function StatusDot({
  tone,
  label,
  children,
  size = "sm",
}: {
  tone: Tone;
  label: string;
  children: ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-label={label}
      title={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold",
        size === "sm" ? "size-[18px] text-[11px]" : "size-[26px] border text-xs",
        size === "md" && (tone === "yes" ? "border-yes/45" : "border-no/45"),
        toneBg[tone],
        toneText[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Thin horizontal bar filled to `share` (0-100). */
export function ShareBar({ share, color = "bg-no", className }: { share: number; color?: string; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-[3px] bg-[#1f1f23]", className)} aria-hidden="true">
      <i className={cn("block h-full", color)} style={{ width: `${Math.min(100, Math.max(0, share))}%` }} />
    </div>
  );
}
