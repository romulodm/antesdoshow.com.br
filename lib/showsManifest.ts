import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** data/shows_manifest.json, written by scripts/build_shows.py. Absent until the first collection. */
export type ShowsManifest = {
  atualizado_em: string;
  anos: Record<string, { contratos: number; valor: number; municipios: number; suspeitos: number }>;
  avisos: string[];
  arquivo: {
    arquivo: string;
    titulo: string;
    descricao: string;
    linhas: number;
    colunas: number;
    bytes: number;
    dicionario: { coluna: string; descricao: string }[];
    fontes: { nome: string; url: string }[];
  };
};

export function readShowsManifest(): ShowsManifest | null {
  const path = join(process.cwd(), "data", "shows_manifest.json");
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as ShowsManifest) : null;
}
