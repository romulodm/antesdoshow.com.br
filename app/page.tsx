import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { CriteriaModal } from "@/components/CriteriaModal";
import { CriteriaPanel } from "@/components/CriteriaPanel";
import { DataDisclaimer } from "@/components/DataDisclaimer";
import { DiscussionTeaser } from "@/components/DiscussionTeaser";
import { Explorer } from "@/components/Explorer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ScenarioProvider } from "@/components/ScenarioContext";
import { ShowsExplorer } from "@/components/shows/ShowsExplorer";
import { ShowsSection } from "@/components/shows/ShowsSection";
import { ShowsTeaser } from "@/components/shows/ShowsTeaser";
import { SiteTabProvider, TabPanel } from "@/components/SiteTabs";
import { TourProvider } from "@/components/tour/Tour";
import { ViewProvider } from "@/components/ViewContext";
import { WorldSection } from "@/components/world/WorldSection";
import { munData, plStats, worldCountries } from "@/lib/data";
import { fmt } from "@/lib/format";
import { readShowsManifest } from "@/lib/showsManifest";

const description = `Só ${fmt(plStats.pass)} de ${fmt(plStats.total)} cidades cumprem os cinco critérios do PL 5870/2026 para pagar show com dinheiro público. Veja a sua cidade, teste outras metas e quanto cada prefeitura gastou com shows desde 2024.`;

export const metadata: Metadata = {
  description,
  openGraph: { title: SITE_NAME, description, type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
};

/**
 * The home page has two views, "Quem pode pagar show" (criteria) and "Gasto com shows" (spending),
 * switched by the tabs in the header and kept in the URL (?aba=gastos), like the open state or city.
 */
export default function Page() {
  const shows = readShowsManifest();
  return (
    <ViewProvider>
      <ScenarioProvider data={munData}>
        <SiteTabProvider>
          <TourProvider>
            <Header page="mapa" />
            <h1 className="sr-only">PL 5870/2026: quem poderia pagar show e quanto as prefeituras gastam</h1>

            <TabPanel tab="criterios">
              {/* Dashboard: criteria · map · list on wide screens, in one row as tall as the spending map's, with the
                  side columns scrolling inside it; the map goes first when it stacks. */}
              <main
                id="mapa"
                className="mx-3 mt-3 grid grid-cols-1 gap-3 sm:mx-[18px] sm:grid-cols-2 xl:grid-cols-[270px_minmax(0,1fr)_300px] xl:grid-rows-[clamp(620px,calc(100vh-90px),880px)]"
              >
                <CriteriaPanel />
                <Explorer />
              </main>
              <div className="mx-3 mt-3 grid grid-cols-1 gap-3 sm:mx-[18px] lg:grid-cols-2">
                {shows && <ShowsTeaser manifest={shows} />}
                <DiscussionTeaser />
              </div>
              <WorldSection countries={worldCountries} />
              <DataDisclaimer page="criterios" />
            </TabPanel>

            {shows && (
              <TabPanel tab="gastos">
                <main id="shows" className="mx-3 mt-3 sm:mx-[18px]">
                  <ShowsExplorer />
                </main>
                <ShowsSection manifest={shows} />
                <DataDisclaimer page="shows" />
              </TabPanel>
            )}

            <Footer />
            <CriteriaModal />
          </TourProvider>
        </SiteTabProvider>
      </ScenarioProvider>
    </ViewProvider>
  );
}
