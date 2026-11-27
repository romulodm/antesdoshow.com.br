import { INDICATORS, rankOf, type CountryData } from "@/lib/world";
import { Kicker } from "../ui";
import { WorldComparison } from "./WorldComparison";

const LATIN_AMERICA = ["ARG", "CHL", "URY", "COL", "PER", "MEX", "ECU", "PRY", "BOL", "CRI", "PAN"];

/** "Chile (95%), Peru (57%) e México (63%)" */
function joinCountries(list: CountryData[], format: (c: CountryData) => string): string {
  const items = list.map((c) => `${c.nome} (${format(c)})`);
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} e ${items.at(-1)}` : (items[0] ?? "");
}

/**
 * "O Brasil no mundo": Brazil against other countries on internationally comparable indicators.
 * The intro is computed from the data at build time; the map and rankings are interactive.
 */
export function WorldSection({ countries }: { countries: CountryData[] }) {
  const brazil = countries.find((c) => c.iso3 === "BRA")!;
  const rank = (k: "esg" | "agua" | "edu" | "saude") => rankOf(countries, "BRA", k)!;

  const sewage = rank("esg");
  const health = rank("saude");
  const education = rank("edu");
  const latinAhead = countries
    .filter((c) => LATIN_AMERICA.includes(c.iso3) && c.esg != null && c.esg > (brazil.esg ?? 0))
    .sort((a, b) => b.esg! - a.esg!);

  return (
    <section id="mundo" aria-labelledby="h-world" className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="world">O Brasil no mundo</Kicker>
      <h2
        id="h-world"
        className="mb-4 font-display text-[clamp(26px,3.2vw,40px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
      >
        Na saúde, entre os primeiros. No esgoto, no meio da fila.
      </h2>
      <div className="grid max-w-[68ch] gap-3 text-[17px] leading-[1.6] text-body">
        <p>
          Comparado a outros países com indicadores internacionais, o Brasil fica em {health.position}º entre{" "}
          {health.total} na cobertura de serviços de saúde, em {education.position}º entre {education.total} na
          aprendizagem e em {sewage.position}º entre {sewage.total} no esgoto: só {INDICATORS.esg.format(brazil.esg)} da
          população tem saneamento gerido com segurança
          {latinAhead.length > 0 && `, menos que ${joinCountries(latinAhead, (c) => INDICATORS.esg.format(c.esg))}`}.
        </p>
        <p className="text-[15px] text-muted">
          O indicador internacional de esgoto não é o mesmo do PL. Ele conta quem tem o esgoto coletado e tratado, ou
          uma fossa adequada, e não só quem está ligado à rede. Por isso o percentual do Brasil aqui não bate com o das
          cidades no mapa de critérios.
        </p>
      </div>

      <WorldComparison countries={countries} />
    </section>
  );
}
