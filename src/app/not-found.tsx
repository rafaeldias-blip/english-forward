import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="simple-state">
      <div className="simple-state-icon">404</div>
      <h1>Página não encontrada</h1>
      <p>Vamos voltar para o caminho certo.</p>
      <Link className="primary-link" href="/">Voltar ao início</Link>
    </main>
  );
}
