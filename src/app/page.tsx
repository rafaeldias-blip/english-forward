import Link from "next/link";
import { ArrowRight, BookOpenCheck, FastForward, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function HomePage() {
  return (
    <main className="landing-shell">
      <section className="landing-card">
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <p className="landing-kicker"><Sparkles size={16} /> Inglês real, acompanhado todos os dias</p>
        <h1>Seu caminho do zero à confiança profissional.</h1>
        <p className="landing-lead landing-lead-desktop">
          Duas modalidades em versão beta, 22 aulas publicadas, prática guiada pelo método PDP e progresso individual.
        </p>
        <p className="landing-lead landing-lead-mobile">Prática guiada pelo método PDP e progresso individual.</p>
        <div className="landing-actions">
          <Link className="primary-link" href="/sign-in">Entrar na minha conta <ArrowRight size={17} /></Link>
          <Link className="secondary-link" href="/preview">Ver demonstração</Link>
        </div>
        <div className="landing-tracks" aria-label="Modalidades do English Forward">
          <article className="landing-track sprint-track">
            <span><FastForward size={20} /></span>
            <div><small>12 aulas publicadas</small><strong>Imersão</strong><p>Fundamentos e conversação A1–A2</p></div>
          </article>
          <article className="landing-track mastery-track">
            <span><ShieldCheck size={20} /></span>
            <div><small>10 aulas publicadas</small><strong>Carreira</strong><p>Comunicação profissional e provas</p></div>
          </article>
        </div>
        <div className="landing-points">
          <span className="landing-catalog-point"><BookOpenCheck size={18} /> Catálogo beta: 22 aulas disponíveis agora</span>
          <span><LockKeyhole size={18} /> Área privada</span>
        </div>
      </section>
    </main>
  );
}
