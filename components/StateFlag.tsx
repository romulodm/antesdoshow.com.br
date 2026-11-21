import { cn } from "@/lib/cn";
import { BASE_PATH, stateDe } from "@/lib/constants";

/**
 * Round state flag. Icons: "Ícones de bandeiras de Estados do Brasil" by Pierre Lapalu (CC0),
 * https://github.com/pierrelapalu/icones-bandeiras-br-uf
 */
export function StateFlag({ uf, size = 24, className }: { uf: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, tiny SVGs
    <img
      src={`${BASE_PATH}/flags/${uf}.svg`}
      width={size}
      height={size}
      alt={`Bandeira ${stateDe(uf)}`}
      loading="lazy"
      decoding="async"
      className={cn("block shrink-0 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.12)]", className)}
    />
  );
}
