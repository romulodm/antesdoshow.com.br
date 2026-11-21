import { ShareButton } from "./ShareButton";
import { HeaderActions } from "./HeaderActions";

export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 4h18l-7 8v7l-4 2v-9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="top">
      <div className="brand">
        <BrandMark />
        responsabilidade gerencial
      </div>
      <HeaderActions />
      <div className="pl">
        <b>PL 5870/2026</b> · Kim Kataguiri (Missão-SP)
      </div>
      <nav className="nav" aria-label="Seções">
        <a className="pill" href="#gestao">Gestão</a>
        <a className="pill" href="#metodologia">Metodologia</a>
      </nav>
      <ShareButton />
    </header>
  );
}
