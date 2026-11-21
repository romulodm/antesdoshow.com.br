import { CriteriaPanel } from "@/components/CriteriaPanel";
import { Editorial } from "@/components/Editorial";
import { Explorer } from "@/components/Explorer";
import { Header } from "@/components/Header";
import { Methodology } from "@/components/Methodology";
import { Scoreboard } from "@/components/Scoreboard";
import { ViewProvider } from "@/components/ViewContext";
import { DATA_EDITIONS } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { munData, stats } from "@/lib/data";
import type { Metadata } from "next";

const description = `Só ${fmt(stats.pass)} de ${fmt(stats.total)} cidades passariam nos critérios do PL 5870/2026 para pagar show com dinheiro público. O esgoto é o que mais derruba: ${fmt(stats.failEsg)} não coletam 90%.`;

export const metadata: Metadata = {
  description,
  openGraph: { title: "Quem pode pagar show", description, type: "website", locale: "pt_BR" },
  twitter: { card: "summary_large_image", title: "Quem pode pagar show", description },
};

export default function Page() {
  return (
    <ViewProvider>
      <Header />
      <Scoreboard stats={stats} />
      <main className="grid">
        <CriteriaPanel stats={stats} />
        <Explorer data={munData} />
      </main>
      <Editorial stats={stats} />
      <Methodology stats={stats} />
      <footer>
        <span>Dados: {DATA_EDITIONS}</span>
        <span>Malha: IBGE via geodata-br</span>
      </footer>
    </ViewProvider>
  );
}
