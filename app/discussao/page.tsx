import type { Metadata } from "next";
import { CapitalsTable } from "@/components/discussao/CapitalsTable";
import { ShowsVsTargets } from "@/components/discussao/ShowsVsTargets";
import { Editorial } from "@/components/Editorial";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Manifesto } from "@/components/Manifesto";
import { Kicker } from "@/components/ui";
import { WorldSection } from "@/components/world/WorldSection";
import { plMunicipalities, plStats, worldCountries } from "@/lib/data";
import { discussionStats } from "@/lib/discussionStats";
import { fmt } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { rankOf } from "@/lib/world";

const TITLE = "O que os dados dizem sobre o PL 5870/2026";
const description = `Esgoto, capitais, gasto com shows por tamanho de cidade e o Brasil no mundo: os números por trás do PL 5870/2026, que deixaria só ${fmt(plStats.pass)} de ${fmt(plStats.total)} cidades pagar show. Os argumentos dos dois lados e outras propostas em debate.`;

export const metadata: Metadata = {
  title: `Discussão · ${SITE_NAME}`,
  description,
  alternates: { canonical: "/discussao" },
  openGraph: { title: TITLE, description, type: "article", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: TITLE, description },
};

/** Divider between the page's three parts: the problem, the data, the possible paths. */
function Part({ n, title }: { n: number; title: string }) {
  return (
    <div className="mx-auto mt-20 max-w-[1180px] px-[18px]">
      <div className="flex items-baseline gap-3 border-t border-line pt-4 text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">
        <span className="font-display text-[22px] font-normal tracking-normal text-ink tabular-nums">{n}</span>
        {title}
      </div>
    </div>
  );
}

export default function DiscussionPage() {
  const crossed = discussionStats(plMunicipalities);
  return (
    <>
      <Header page="discussao" />
      <main>
        <header className="mx-auto mt-10 max-w-[1180px] px-[18px]">
          <Kicker tone="alert">Discussão</Kicker>
          <h1 className="mb-4 font-display text-[clamp(30px,4.2vw,52px)] leading-[1.05] font-semibold tracking-[-0.02em] text-balance">
            {TITLE}
          </h1>
          <p className="max-w-[68ch] text-[18px] leading-[1.6] text-body">
            O que o projeto exige, os argumentos a favor e contra, os números das duas visões do site (as metas e o
            gasto com shows) lado a lado e outras propostas que aparecem no debate. O site não toma posição, e todos os
            dados podem ser baixados e conferidos.
          </p>
        </header>

        <Part n={1} title="O projeto e a discussão" />
        <Editorial stats={plStats} municipalities={plMunicipalities} />

        <Part n={2} title="Os dados" />
        {crossed && <ShowsVsTargets stats={crossed} />}
        {crossed && <CapitalsTable rows={crossed.capitals} period={crossed.period} />}
        <WorldSection countries={worldCountries} />

        <Part n={3} title="Caminhos em debate" />
        <Manifesto
          stats={plStats}
          municipalities={plMunicipalities}
          sewageRank={rankOf(worldCountries, "BRA", "esg")!}
        />
      </main>
      <Footer />
    </>
  );
}
