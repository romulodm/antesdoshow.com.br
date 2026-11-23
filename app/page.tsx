import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { CriteriaModal } from "@/components/CriteriaModal";
import { CriteriaPanel } from "@/components/CriteriaPanel";
import { Editorial } from "@/components/Editorial";
import { Explorer } from "@/components/Explorer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Manifesto } from "@/components/Manifesto";
import { Methodology } from "@/components/Methodology";
import { ScenarioProvider } from "@/components/ScenarioContext";
import { ShowsSection } from "@/components/shows/ShowsSection";
import { ViewProvider } from "@/components/ViewContext";
import { WorldSection } from "@/components/world/WorldSection";
import { munData, plMunicipalities, plStats, worldCountries } from "@/lib/data";
import { rankOf } from "@/lib/world";
import { fmt } from "@/lib/format";
import { readShowsManifest } from "@/lib/showsManifest";

const description = `Só ${fmt(plStats.pass)} de ${fmt(plStats.total)} cidades passariam nos critérios do PL 5870/2026 para pagar show com dinheiro público. O esgoto é o que mais derruba: ${fmt(plStats.failEsg)} não coletam 90%. Teste outras metas e veja o que já premia boa gestão no Brasil.`;

export const metadata: Metadata = {
  description,
  openGraph: { title: SITE_NAME, description, type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
};

export default function Page() {
  const shows = readShowsManifest();
  return (
    <ViewProvider>
      <ScenarioProvider data={munData}>
        <Header shows={shows != null} />
        {/* The page title for screen readers and search; the visible count sits next to the map tabs. */}
        <h1 className="sr-only">PL 5870/2026: quais cidades poderiam pagar show</h1>
        {/* Dashboard: criteria · map · list on wide screens; the map goes first when it stacks. */}
        <main
          id="mapa"
          className="mx-3 mt-3 grid grid-cols-1 gap-3 sm:mx-[18px] sm:grid-cols-2 xl:grid-cols-[270px_minmax(0,1fr)_300px]"
        >
          <CriteriaPanel />
          <Explorer />
        </main>
        <Editorial stats={plStats} municipalities={plMunicipalities} />
        {shows && <ShowsSection manifest={shows} />}
        <WorldSection countries={worldCountries} />
        <Manifesto
          stats={plStats}
          municipalities={plMunicipalities}
          sewageRank={rankOf(worldCountries, "BRA", "esg")!}
        />
        <Methodology stats={plStats} />
        <Footer />
        <CriteriaModal />
      </ScenarioProvider>
    </ViewProvider>
  );
}
