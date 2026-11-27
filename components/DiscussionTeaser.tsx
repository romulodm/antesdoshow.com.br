import { BASE_PATH } from "@/lib/constants";
import { Kicker } from "./ui";

/** Card under the criteria map that sends people to /discussao. */
export function DiscussionTeaser() {
  return (
    <aside
      aria-labelledby="h-discussion-teaser"
      className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[14px] border border-alert/30 bg-alert/[0.06] px-5 py-4"
    >
      <div className="min-w-[min(100%,280px)] flex-1">
        <Kicker tone="alert">Discussão</Kicker>
        <p id="h-discussion-teaser" className="m-0 text-[15px] leading-[1.5] text-body">
          O que os dados dizem: o esgoto, as capitais, o gasto com shows por tamanho de cidade e os caminhos que o
          Brasil já testou.
        </p>
      </div>
      <a
        href={`${BASE_PATH}/discussao`}
        className="rounded-full bg-ink px-4 py-[9px] text-[13px] font-semibold whitespace-nowrap text-page no-underline hover:bg-white"
      >
        Ler a discussão ›
      </a>
    </aside>
  );
}
