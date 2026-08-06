"use client";

export default function GlobalRouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="simple-state">
      <div className="simple-state-icon">!</div>
      <h1>Algo não saiu como esperado</h1>
      <p>Nenhum dado foi perdido. Tente carregar esta área novamente.</p>
      <button className="primary-button" type="button" onClick={reset}>Tentar novamente</button>
    </main>
  );
}
