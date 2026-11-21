import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";

/**
 * Round country flag. Icons: circle-flags by HatScripts (MIT),
 * https://github.com/HatScripts/circle-flags, copied by scripts/build_world.mjs.
 */
export function CountryFlag({
  iso3,
  name,
  size = 20,
  className,
}: {
  iso3: string;
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, tiny SVGs
    <img
      src={`${BASE_PATH}/flags/world/${iso3}.svg`}
      width={size}
      height={size}
      alt={`Bandeira: ${name}`}
      loading="lazy"
      decoding="async"
      className={cn("block shrink-0 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.12)]", className)}
    />
  );
}
