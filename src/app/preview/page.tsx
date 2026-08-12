import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpenCheck, LockKeyhole, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { courses, formatCourseDuration } from "@/lib/course-data";

export default function PreviewPage() {
  return (
    <main className="landing-shell">
      <section className="landing-card preview-summary">
        <Link className="back-link" href="/"><ArrowLeft size={16} /> Voltar</Link>
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <p className="landing-kicker"><LockKeyhole size={16} /> Demonstração pública, sem material pedagógico protegido</p>
        <h1>Veja o que já está publicado.</h1>
        <p className="landing-lead">
          O produto está em beta. Esta página apresenta o catálogo real; aulas, atividades, progresso e apostilas exigem uma conta autorizada.
        </p>
        <div className="landing-tracks" aria-label="Catálogo publicado">
          {Object.values(courses).map((course) => (
            <article className={`landing-track ${course.id === "immersion" ? "sprint-track" : "mastery-track"}`} key={course.id}>
              <span><BookOpenCheck size={20} /></span>
              <div>
                <small>{course.totalLessons} aulas · {formatCourseDuration(course.totalMinutes)}</small>
                <strong>{course.shortTitle}</strong>
                <p>{course.description}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="landing-points">
          <span><ShieldCheck size={18} /> Progresso, quizzes e tentativas salvos individualmente</span>
          <span><LockKeyhole size={18} /> Apostilas entregues somente após autenticação</span>
        </div>
        <div className="landing-actions">
          <Link className="primary-link" href="/sign-in">Entrar na área do aluno <ArrowRight size={17} /></Link>
        </div>
      </section>
    </main>
  );
}
