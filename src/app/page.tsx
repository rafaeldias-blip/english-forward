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
        <p className="landing-lead">
          Duas modalidades, aulas guiadas pelo método PDP, progresso individual e avaliações todos os sábados.
        </p>
        <div className="landing-actions">
          <Link className="primary-link" href="/sign-in">Entrar na minha conta <ArrowRight size={17} /></Link>
          <Link className="secondary-link" href="/preview">Ver demonstração</Link>
        </div>
        <div className="landing-tracks" aria-label="Modalidades do English Forward">
          <article className="landing-track sprint-track">
            <span><FastForward size={20} /></span>
            <div><small>3 meses</small><strong>Sprint</strong><p>Fast-Track Proficiency</p></div>
          </article>
          <article className="landing-track mastery-track">
            <span><ShieldCheck size={20} /></span>
            <div><small>8 meses</small><strong>Mastery</strong><p>Complete Mastery Track</p></div>
          </article>
        </div>
        <div className="landing-points">
          <span><BookOpenCheck size={18} /> Imersão de 3 meses + carreira de 8 meses</span>
          <span><LockKeyhole size={18} /> Área privada para até cinco pessoas</span>
        </div>
      </section>
    </main>
  );
}
