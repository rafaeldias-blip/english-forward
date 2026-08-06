import Link from "next/link";
import { ArrowRight, BookOpenCheck, LockKeyhole, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <main className="landing-shell">
      <section className="landing-card">
        <div className="landing-brand"><span>E</span>English Forward</div>
        <p className="landing-kicker"><Sparkles size={16} /> Inglês real, acompanhado todos os dias</p>
        <h1>Seu caminho do zero à confiança profissional.</h1>
        <p className="landing-lead">
          Duas modalidades, aulas guiadas pelo método PDP, progresso individual e avaliações todos os sábados.
        </p>
        <div className="landing-actions">
          <Link className="primary-link" href="/sign-in">Entrar na minha conta <ArrowRight size={17} /></Link>
          <Link className="secondary-link" href="/preview">Ver demonstração</Link>
        </div>
        <div className="landing-points">
          <span><BookOpenCheck size={18} /> Imersão de 3 meses + carreira de 8 meses</span>
          <span><LockKeyhole size={18} /> Área privada para até cinco pessoas</span>
        </div>
      </section>
    </main>
  );
}
