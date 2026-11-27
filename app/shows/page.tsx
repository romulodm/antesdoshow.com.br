import type { Metadata } from "next";
import { BASE_PATH } from "@/lib/constants";
import { ShowsRedirect } from "./ShowsRedirect";

// The spending map is now the "Gasto com shows" view of the home page; this keeps old links working.
export const metadata: Metadata = { robots: { index: false }, alternates: { canonical: "/?aba=gastos" } };

export default function ShowsPage() {
  return (
    <p className="p-6 text-[14px] text-muted">
      O mapa de gastos com shows mudou de endereço.{" "}
      <a href={`${BASE_PATH}/?aba=gastos`} className="text-ink underline">
        Abrir o mapa
      </a>
      <ShowsRedirect />
    </p>
  );
}
