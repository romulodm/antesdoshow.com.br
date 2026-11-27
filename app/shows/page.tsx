import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataDisclaimer } from "@/components/DataDisclaimer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ScenarioProvider } from "@/components/ScenarioContext";
import { ShowsExplorer } from "@/components/shows/ShowsExplorer";
import { ShowsSection } from "@/components/shows/ShowsSection";
import { munData } from "@/lib/data";
import { fmt } from "@/lib/format";
import { brlShort } from "@/lib/showsFormat";
import { readShowsManifest } from "@/lib/showsManifest";
import { SITE_NAME } from "@/lib/site";

const TITLE = "Quanto cada prefeitura gastou com shows";

function describe(): string {
  const shows = readShowsManifest();
  if (!shows) return "Contratos de shows publicados pelas prefeituras no Portal Nacional de Contratações Públicas.";
  const years = Object.keys(shows.anos).map(Number).sort();
  const all = Object.values(shows.anos);
  const contracts = all.reduce((s, y) => s + y.contratos, 0);
  const value = all.reduce((s, y) => s + y.valor, 0);
  return `De ${years[0]} a ${years.at(-1)}, prefeituras publicaram ${fmt(contracts)} contratos de shows sem licitação no PNCP, somando ${brlShort(value)}. Veja quanto o seu estado e a sua cidade gastaram, por ano e por habitante.`;
}

const description = describe();

export const metadata: Metadata = {
  title: `${TITLE} · ${SITE_NAME}`,
  description,
  alternates: { canonical: "/shows" },
  openGraph: { title: TITLE, description, type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: TITLE, description },
};

export default function ShowsPage() {
  const shows = readShowsManifest();
  if (!shows) notFound();
  return (
    // The provider gives the map the municipalities (names, population); the criteria are not used here.
    <ScenarioProvider data={munData}>
      <Header page="shows" />
      <h1 className="sr-only">{TITLE}</h1>
      <main id="shows" className="mx-3 mt-3 sm:mx-[18px]">
        <ShowsExplorer />
      </main>
      <ShowsSection manifest={shows} />
      <DataDisclaimer page="shows" />
      <Footer />
    </ScenarioProvider>
  );
}
