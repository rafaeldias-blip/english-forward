"use client";

import { useEffect, useMemo, useState } from "react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Bookmark,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock3,
  Headphones,
  LayoutDashboard,
  Library,
  LockKeyhole,
  Menu,
  Mic,
  Music2,
  Play,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from "lucide-react";
import { courses, findLesson, type CourseId } from "@/lib/course-data";
import type { StoredProgress } from "@/lib/progress";

type DashboardProps = {
  preview?: boolean;
  userName: string;
  isAdmin?: boolean;
  initialProgress?: Record<CourseId, StoredProgress | null>;
};

const navItems = [
  { label: "Visão geral", icon: LayoutDashboard },
  { label: "Minhas aulas", icon: BookOpen, current: true },
  { label: "Avaliações", icon: CalendarCheck },
  { label: "Meu progresso", icon: BarChart3 },
  { label: "Biblioteca", icon: Library }
];

function formatPosition(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

export function CourseDashboard({ preview = false, userName, isAdmin = false, initialProgress }: DashboardProps) {
  const [courseId, setCourseId] = useState<CourseId>("immersion");
  const [selectedLessonId, setSelectedLessonId] = useState(
    initialProgress?.immersion?.lessonId ?? "i-06"
  );
  const [completedByCourse, setCompletedByCourse] = useState<Record<CourseId, number>>({
    immersion: courses.immersion.defaultCompletedLessons,
    career: courses.career.defaultCompletedLessons
  });
  const [positionSeconds, setPositionSeconds] = useState(
    initialProgress?.immersion?.positionSeconds ?? 522
  );
  const [mobileLessonsOpen, setMobileLessonsOpen] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const course = courses[courseId];
  const selectedLesson = useMemo(
    () => findLesson(course, selectedLessonId),
    [course, selectedLessonId]
  );
  const completion = Math.min(
    100,
    Math.round((completedByCourse[courseId] / course.totalLessons) * 100)
  );
  const currentModule = course.modules.find((module) =>
    module.lessons.some((lesson) => lesson.id === selectedLesson.id)
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function persistProgress(nextProgress: StoredProgress) {
    if (preview) {
      setToast("Demonstração: o progresso real será salvo por usuário.");
      return;
    }

    try {
      const response = await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextProgress)
      });
      if (!response.ok) throw new Error("save_failed");
      setToast("Progresso salvo com segurança.");
    } catch {
      setToast("Não foi possível salvar agora. Tente novamente.");
    }
  }

  function changeCourse(nextCourseId: CourseId) {
    const stored = initialProgress?.[nextCourseId];
    const nextCourse = courses[nextCourseId];
    const allLessons = nextCourse.modules.flatMap((module) => module.lessons);
    const fallbackLesson = allLessons.find(
      (lesson) => lesson.number === nextCourse.defaultCompletedLessons + 1
    ) ?? allLessons[0];
    setCourseId(nextCourseId);
    setSelectedLessonId(stored?.lessonId ?? fallbackLesson.id);
    setPositionSeconds(stored?.positionSeconds ?? 0);
    setMobileLessonsOpen(false);
  }

  function chooseLesson(lessonId: string) {
    setSelectedLessonId(lessonId);
    setPositionSeconds(0);
    setMobileLessonsOpen(false);
    void persistProgress({ courseId, lessonId, completed: false, positionSeconds: 0 });
  }

  function completeCurrentLesson() {
    setCompletedByCourse((current) => ({
      ...current,
      [courseId]: Math.min(course.totalLessons, current[courseId] + 1)
    }));
    setLessonOpen(false);
    void persistProgress({
      courseId,
      lessonId: selectedLesson.id,
      completed: true,
      positionSeconds: selectedLesson.durationMinutes * 60
    });
  }

  const lessonMenu = (
    <>
      <div className="lessons-heading">
        <div>
          <p className="eyebrow">Trilha completa</p>
          <h2>Aulas do curso</h2>
        </div>
        <button className="mobile-close" type="button" onClick={() => setMobileLessonsOpen(false)} aria-label="Fechar menu de aulas">
          <X size={19} />
        </button>
      </div>

      <div className="course-tabs" aria-label="Modalidade do curso">
        {(Object.keys(courses) as CourseId[]).map((id) => (
          <button
            key={id}
            type="button"
            className={courseId === id ? "course-tab active" : "course-tab"}
            aria-pressed={courseId === id}
            onClick={() => changeCourse(id)}
          >
            {id === "immersion" ? "3 meses" : "8 meses"}
          </button>
        ))}
      </div>

      <div className="mini-progress">
        <div className="mini-progress-copy">
          <strong>{course.shortTitle}</strong>
          <span>{completion}%</span>
        </div>
        <div className="progress-track" role="progressbar" aria-label={`Progresso em ${course.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}>
          <span style={{ width: `${completion}%` }} />
        </div>
      </div>

      <div className="module-list">
        {course.modules.map((module) => {
          const completedInModule = module.lessons.filter(
            (lesson) => lesson.number <= completedByCourse[courseId]
          ).length;
          return (
            <section className="module" key={module.id}>
              <div className="module-heading">
                <span>{module.title}</span>
                <span>{completedInModule}/{module.lessons.length}</span>
              </div>
              <div className="lesson-list">
                {module.lessons.map((lesson) => {
                  const done = lesson.number <= completedByCourse[courseId];
                  const current = lesson.id === selectedLesson.id;
                  return (
                    <button
                      type="button"
                      key={lesson.id}
                      className={`lesson-row${current ? " current" : ""}`}
                      aria-current={current ? "step" : undefined}
                      onClick={() => chooseLesson(lesson.id)}
                    >
                      <span className={`lesson-status${done ? " done" : ""}`}>
                        {done ? <Check size={15} /> : lesson.number}
                      </span>
                      <span className="lesson-copy">
                        <strong>Aula {lesson.number}</strong>
                        <span>{lesson.shortTitle}</span>
                      </span>
                      <span className="lesson-duration">{lesson.durationMinutes}m</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );

  return (
    <main className="dashboard-page">
      <div className="dashboard-shell">
        <aside className="app-sidebar">
          <div className="app-brand"><span>E</span><strong>English Forward</strong></div>
          <nav className="app-nav" aria-label="Navegação principal">
            {navItems.map(({ label, icon: Icon, current }) => (
              <button key={label} type="button" className={current ? "nav-item current" : "nav-item"} aria-current={current ? "page" : undefined}>
                <Icon size={18} />{label}
              </button>
            ))}
          </nav>
          <div className="streak-card">
            <Sparkles size={18} />
            <strong>Sequência: 16 dias</strong>
            <span>Próxima meta: 21 dias</span>
          </div>
        </aside>

        <aside className="lesson-sidebar" aria-label="Menu de aulas">{lessonMenu}</aside>

        {mobileLessonsOpen && (
          <div className="mobile-drawer-backdrop" role="presentation" onClick={() => setMobileLessonsOpen(false)}>
            <aside className="mobile-lesson-drawer" aria-label="Menu de aulas no celular" onClick={(event) => event.stopPropagation()}>{lessonMenu}</aside>
          </div>
        )}

        <section className="dashboard-content">
          <header className="dashboard-header">
            <div>
              <p className="eyebrow">Quarta-feira · Semana 3</p>
              <h1>Boa tarde, {userName}</h1>
              <p>Seu próximo passo está pronto.</p>
            </div>
            <div className="profile-area">
              {preview ? (
                <span className="preview-badge"><LockKeyhole size={14} /> Demonstração segura</span>
              ) : (
                <>
                  {isAdmin && (
                    <Link className="admin-access-link" href="/admin">
                      <Users size={16} /> Gerenciar acessos
                    </Link>
                  )}
                  <UserButton />
                </>
              )}
            </div>
          </header>

          <button className="mobile-lessons-button" type="button" onClick={() => setMobileLessonsOpen(true)}>
            <Menu size={18} /> Abrir aulas <span>Aula {selectedLesson.number} de {course.totalLessons}</span>
          </button>

          <section className="overall-progress" aria-labelledby="overall-progress-title">
            <div className="overall-progress-top">
              <div>
                <p className="eyebrow">Sua evolução</p>
                <h2 id="overall-progress-title">{course.title}</h2>
                <p>{completedByCourse[courseId]} de {course.totalLessons} aulas · {Math.round((completion / 100) * course.totalHours)} de {course.totalHours} horas</p>
              </div>
              <strong>{completion}%</strong>
            </div>
            <div className="progress-track large" role="progressbar" aria-label="Progresso geral do curso" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}>
              <span style={{ width: `${completion}%` }} />
            </div>
          </section>

          <section className="resume-card" aria-labelledby="resume-title">
            <div className="resume-glow" />
            <div className="resume-copy">
              <p className="resume-kicker"><Bookmark size={16} /> Continuar de onde você parou</p>
              <h2 id="resume-title">{selectedLesson.title}</h2>
              <p>{currentModule?.title} · Aula {selectedLesson.number} · {positionSeconds > 0 ? `Você parou em ${formatPosition(positionSeconds)}` : "Pronta para começar"}</p>
              <div className="resume-meta">
                <span><Headphones size={16} /> {selectedLesson.focus}</span>
                <span><Clock3 size={16} /> {selectedLesson.durationMinutes} minutos</span>
              </div>
            </div>
            <button className="continue-button" type="button" onClick={() => setLessonOpen(true)}>
              <Play size={17} fill="currentColor" /> {positionSeconds > 0 ? "Continuar aula" : "Começar aula"}
            </button>
          </section>

          <div className="dashboard-grid">
            <section className="content-panel today-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">Método PDP</p><h2>Plano de hoje</h2><p>Produção oral com situações reais.</p></div>
                <span className="time-pill">32 min no total</span>
              </div>
              <div className="task-list">
                {[
                  { icon: Headphones, title: "Escuta em camadas", detail: "Diálogo curto com nativos", time: "8 min" },
                  { icon: Mic, title: "Desafio de fala", detail: "Descreva uma foto sem traduzir", time: "9 min" },
                  { icon: Repeat2, title: "Recall PDP", detail: "Recupere frases sem consultar", time: "5 min" },
                  { icon: Music2, title: "Música da semana", detail: "What a Wonderful World", time: "10 min" }
                ].map(({ icon: Icon, title, detail, time }) => (
                  <button className="task-row" type="button" key={title} onClick={() => setToast(`${title}: atividade pronta para iniciar.`)}>
                    <span className="task-icon"><Icon size={18} /></span>
                    <span className="task-copy"><strong>{title}</strong><span>{detail}</span></span>
                    <span className="task-time">{time}</span>
                    <ChevronRight className="task-arrow" size={17} />
                  </button>
                ))}
              </div>
            </section>

            <aside className="content-panel assessment-panel">
              <span className="assessment-kicker">Todo sábado</span>
              <h2>Avaliação semanal #3</h2>
              <p>Confirma o aprendizado da semana e prepara sua revisão personalizada.</p>
              <div className="assessment-parts">
                <span>Listening <strong>8 itens</strong></span>
                <span>Vocabulário <strong>12 itens</strong></span>
                <span>Writing <strong>1 tarefa</strong></span>
                <span>Speaking <strong>1 áudio</strong></span>
              </div>
              <button className="assessment-button" type="button" onClick={() => setToast("A avaliação será liberada no sábado.")}>Ver avaliação <ChevronRight size={17} /></button>
            </aside>
          </div>

          <footer className="security-footer"><ShieldCheck size={16} /> Sessão individual · progresso privado · acesso limitado a cinco pessoas</footer>
        </section>
      </div>

      {lessonOpen && (
        <div className="lesson-modal-backdrop" role="presentation" onClick={() => setLessonOpen(false)}>
          <section className="lesson-modal" role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title" onClick={(event) => event.stopPropagation()}>
            <div className="lesson-modal-head">
              <div><p className="eyebrow">{currentModule?.title}</p><h2 id="lesson-modal-title">{selectedLesson.title}</h2></div>
              <button className="icon-button" type="button" aria-label="Fechar aula" onClick={() => setLessonOpen(false)}><X size={20} /></button>
            </div>
            <div className="lesson-player">
              <button type="button" aria-label="Reproduzir aula"><Play size={28} fill="currentColor" /></button>
              <div><strong>Inglês real em contexto</strong><span>{selectedLesson.durationMinutes} minutos · legendas em inglês disponíveis</span></div>
            </div>
            <div className="pdp-steps">
              <span><strong>PRE</strong> Ative o que já sabe</span>
              <span><strong>DURING</strong> Compreenda em camadas</span>
              <span><strong>POST</strong> Produza sem copiar</span>
            </div>
            <div className="lesson-modal-actions">
              <button className="secondary-button" type="button" onClick={() => setLessonOpen(false)}>Voltar ao painel</button>
              <button className="primary-button" type="button" onClick={completeCurrentLesson}><Check size={17} /> Marcar como concluída</button>
            </div>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
