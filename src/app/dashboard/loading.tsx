import { BrandMark } from "@/components/brand-mark";

export default function DashboardLoading() {
  return (
    <main className="loading-screen" aria-label="Carregando sua área de estudos">
      <div className="loading-mark"><BrandMark title="English Forward" /></div>
      <p>Preparando sua próxima aula…</p>
    </main>
  );
}
