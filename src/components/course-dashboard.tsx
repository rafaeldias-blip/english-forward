"use client";

import { useEffect, useMemo, useState } from "react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  Download,
  ExternalLink,
  FileText,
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
  Target,
  Trophy,
  Users,
  X
} from "lucide-react";
import { courses, findLesson, type Course, type CourseId, type Lesson } from "@/lib/course-data";
import { getLessonPdfPath, getLessonResource, readingBooks, type LessonResource } from "@/lib/lesson-resources";
import type { StoredProgress } from "@/lib/progress";
import { ListeningPractice } from "@/components/listening-practice";
import { SpeakingPractice } from "@/components/speaking-practice";
import { WeeklyAssessment } from "@/components/weekly-assessment";
import { BrandMark } from "@/components/brand-mark";

type DashboardProps = {
  preview?: boolean;
  userName: string;
  isAdmin?: boolean;
  initialProgress?: Record<CourseId, StoredProgress | null>;
};

type DashboardSection = "overview" | "guide" | "lessons" | "assessments" | "progress" | "library";
type LessonTab = "theory" | "listening" | "speaking" | "music";

const navItems: Array<{
  id: DashboardSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "guide", label: "Como começar", icon: Compass },
  { id: "lessons", label: "Minhas aulas", icon: BookOpen },
  { id: "assessments", label: "Avaliações", icon: CalendarCheck },
  { id: "progress", label: "Meu progresso", icon: BarChart3 },
  { id: "library", label: "Biblioteca", icon: Library }
];

const sectionCopy: Record<DashboardSection, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "Plano ativo · Método PDP", title: "Seu próximo passo está pronto", description: "Prática curta, frequente e conectada ao inglês real." },
  guide: { eyebrow: "Primeiros passos", title: "Como começar", description: "Um roteiro simples para estudar com consistência desde o primeiro dia." },
  lessons: { eyebrow: "Aula em andamento", title: "Estude, escute e fale", description: "Teoria objetiva seguida de produção e feedback imediato." },
  assessments: { eyebrow: "Todo sábado", title: "Avaliação semanal", description: "Confirme o que aprendeu e descubra o que revisar." },
  progress: { eyebrow: "Evolução individual", title: "Meu progresso", description: "Acompanhe aulas, módulos e consistência de estudo." },
  library: { eyebrow: "Materiais do curso", title: "Biblioteca", description: "Apostilas, músicas e três leituras paradidáticas." }
};

function formatPosition(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function LessonMenu({
  course,
  courseId,
  selectedLessonId,
  completion,
  completedLessons,
  onCourseChange,
  onLessonChange,
  onClose
}: {
  course: Course;
  courseId: CourseId;
  selectedLessonId: string;
  completion: number;
  completedLessons: number;
  onCourseChange: (courseId: CourseId) => void;
  onLessonChange: (lessonId: string) => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="lessons-heading">
        <div><p className="eyebrow">Trilha completa</p><h2>Aulas do curso</h2></div>
        {onClose && <button className="mobile-close" type="button" onClick={onClose} aria-label="Fechar menu de aulas"><X size={19} /></button>}
      </div>

      <div className="course-tabs" aria-label="Modalidade do curso">
        {(Object.keys(courses) as CourseId[]).map((id) => (
          <button key={id} type="button" className={courseId === id ? "course-tab active" : "course-tab"} aria-pressed={courseId === id} onClick={() => onCourseChange(id)}>
            <strong>{id === "immersion" ? "Sprint" : "Mastery"}</strong>
            <small>{id === "immersion" ? "3 meses" : "8 meses"}</small>
          </button>
        ))}
      </div>

      <div className="mini-progress">
        <div className="mini-progress-copy"><strong>{course.shortTitle}</strong><span>{completion}%</span></div>
        <div className="progress-track" role="progressbar" aria-label={`Progresso em ${course.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><span style={{ width: `${completion}%` }} /></div>
      </div>

      <div className="module-list">
        {course.modules.map((module) => {
          const completedInModule = module.lessons.filter((lesson) => lesson.number <= completedLessons).length;
          return (
            <section className="module" key={module.id}>
              <div className="module-heading"><span>{module.title}</span><span>{completedInModule}/{module.lessons.length}</span></div>
              <div className="lesson-list">
                {module.lessons.map((lesson) => {
                  const done = lesson.number <= completedLessons;
                  const current = lesson.id === selectedLessonId;
                  return (
                    <button type="button" key={lesson.id} className={`lesson-row${current ? " current" : ""}`} aria-current={current ? "step" : undefined} onClick={() => onLessonChange(lesson.id)}>
                      <span className={`lesson-status${done ? " done" : ""}`}>{done ? <Check size={15} /> : lesson.number}</span>
                      <span className="lesson-copy"><strong>Aula {lesson.number}</strong><span>{lesson.shortTitle}</span></span>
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
}

function OverviewScreen({
  course,
  lesson,
  resource,
  currentModuleTitle,
  completion,
  completedLessons,
  positionSeconds,
  onContinue,
  onOpenActivity,
  onAssessment
}: {
  course: Course;
  lesson: Lesson;
  resource: LessonResource;
  currentModuleTitle?: string;
  completion: number;
  completedLessons: number;
  positionSeconds: number;
  onContinue: () => void;
  onOpenActivity: (tab: LessonTab) => void;
  onAssessment: () => void;
}) {
  return (
    <>
      <section className="overall-progress" aria-labelledby="overall-progress-title">
        <div className="overall-progress-top">
          <div><p className="eyebrow">Sua evolução</p><h2 id="overall-progress-title">{course.title}</h2><p>{completedLessons} de {course.totalLessons} aulas · {Math.round((completion / 100) * course.totalHours)} de {course.totalHours} horas</p></div>
          <strong>{completion}%</strong>
        </div>
        <div className="progress-track large" role="progressbar" aria-label="Progresso geral do curso" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><span style={{ width: `${completion}%` }} /></div>
      </section>

      <div className="pdp-ribbon" aria-label="Etapas do método PDP">
        <span><b>01</b><strong>Presentation</strong><small>Entenda</small></span>
        <ChevronRight aria-hidden="true" size={17} />
        <span><b>02</b><strong>Practice</strong><small>Pratique</small></span>
        <ChevronRight aria-hidden="true" size={17} />
        <span><b>03</b><strong>Production</strong><small>Produza</small></span>
      </div>

      <section className="resume-card" aria-labelledby="resume-title">
        <div className="resume-glow" />
        <div className="resume-copy">
          <p className="resume-kicker"><BookOpen size={16} /> Continuar de onde você parou</p>
          <h2 id="resume-title">{lesson.title}</h2>
          <p>{currentModuleTitle} · Aula {lesson.number} · {positionSeconds > 0 ? `Você parou em ${formatPosition(positionSeconds)}` : "Pronta para começar"}</p>
          <div className="resume-meta"><span><Headphones size={16} /> {lesson.focus}</span><span><Clock3 size={16} /> {lesson.durationMinutes} minutos</span></div>
        </div>
        <button className="continue-button" type="button" onClick={onContinue}><Play size={17} fill="currentColor" /> {positionSeconds > 0 ? "Continuar aula" : "Começar aula"}</button>
      </section>

      <div className="dashboard-grid">
        <section className="content-panel today-panel">
          <div className="panel-heading"><div><p className="eyebrow">Método PDP</p><h2>Plano de hoje</h2><p>{resource.objective}</p></div><span className="time-pill">32 min no total</span></div>
          <div className="task-list">
            {[
              { icon: Headphones, title: "Escuta em camadas", detail: "Três passagens com voz em inglês", time: "8 min", tab: "listening" as LessonTab },
              { icon: Mic, title: "Desafio de fala", detail: "Reconhecimento e feedback imediato", time: "9 min", tab: "speaking" as LessonTab },
              { icon: Repeat2, title: "Teoria + recall PDP", detail: "Exemplos e recuperação ativa", time: "5 min", tab: "theory" as LessonTab },
              { icon: Music2, title: "Música da semana", detail: `${resource.music.title} · ${resource.music.artist}`, time: "10 min", tab: "music" as LessonTab }
            ].map(({ icon: Icon, title, detail, time, tab }) => (
              <button className="task-row" type="button" key={title} onClick={() => onOpenActivity(tab)}>
                <span className="task-icon"><Icon size={18} /></span><span className="task-copy"><strong>{title}</strong><span>{detail}</span></span><span className="task-time">{time}</span><ChevronRight className="task-arrow" size={17} />
              </button>
            ))}
          </div>
        </section>

        <aside className="content-panel assessment-panel">
          <span className="assessment-kicker">Todo sábado</span>
          <h2>Avaliação da aula {lesson.number}</h2>
          <p>Vocabulário, contexto, listening e speaking com correção imediata.</p>
          <div className="assessment-parts"><span>Vocabulário <strong>2 itens</strong></span><span>Listening <strong>1 item</strong></span><span>Speaking <strong>1 item</strong></span></div>
          <button className="assessment-button" type="button" onClick={onAssessment}>Iniciar avaliação <ChevronRight size={17} /></button>
        </aside>
      </div>
    </>
  );
}

function StudyGuideScreen({
  course,
  onStart,
  onOverview
}: {
  course: Course;
  onStart: () => void;
  onOverview: () => void;
}) {
  const isSprint = course.id === "immersion";

  return (
    <section className="screen-panel guide-screen" aria-labelledby="guide-screen-title">
      <div className="screen-hero compact-hero guide-hero">
        <div>
          <p className="eyebrow">Comece com clareza</p>
          <h2 id="guide-screen-title">Seu primeiro estudo no English Forward</h2>
          <p>Siga esta ordem na primeira semana. A plataforma cuida da sequência; você precisa apenas estudar uma etapa de cada vez.</p>
        </div>
        <span className="hero-icon"><Compass size={25} /></span>
      </div>

      <div className="guide-layout">
        <section className="guide-card guide-steps-card">
          <div className="guide-card-heading">
            <div><p className="eyebrow">Primeira sessão</p><h3>Faça nesta ordem</h3></div>
            <span className={isSprint ? "track-label sprint" : "track-label mastery"}>{isSprint ? "Sprint · 3 meses" : "Mastery · 8 meses"}</span>
          </div>
          <ol className="getting-started-steps">
            <li><span>1</span><div><strong>Abra “Minhas aulas”</strong><p>Comece pela aula indicada como atual. Não pule conteúdos na primeira semana.</p></div></li>
            <li><span>2</span><div><strong>Presentation: entenda</strong><p>Leia a teoria, observe os exemplos e marque as expressões que você realmente usaria.</p></div></li>
            <li><span>3</span><div><strong>Practice: escute e repita</strong><p>Faça as três camadas de escuta. Depois repita uma frase curta sem olhar.</p></div></li>
            <li><span>4</span><div><strong>Production: fale</strong><p>Complete o desafio de fala. O objetivo inicial é comunicar com clareza, não buscar perfeição.</p></div></li>
            <li><span>5</span><div><strong>Conclua e acompanhe</strong><p>Marque a aula como concluída e confira o avanço em “Meu progresso”.</p></div></li>
          </ol>
        </section>

        <aside className="guide-card daily-routine" aria-labelledby="daily-routine-title">
          <p className="eyebrow">Rotina recomendada</p>
          <h3 id="daily-routine-title">35 minutos por dia</h3>
          <div className="routine-list">
            <span><b>05</b><div><strong>Preparar</strong><small>Revisar a aula anterior</small></div></span>
            <span><b>15</b><div><strong>Aprender</strong><small>Teoria e exemplos</small></div></span>
            <span><b>10</b><div><strong>Praticar</strong><small>Listening e speaking</small></div></span>
            <span><b>05</b><div><strong>Recordar</strong><small>Falar sem consultar</small></div></span>
          </div>
          <div className="guide-tip"><Headphones size={20} /><p>Use fones de ouvido e estude em voz alta. O áudio só é acessado quando você inicia o desafio de fala.</p></div>
        </aside>
      </div>

      <section className="guide-card first-week" aria-labelledby="first-week-title">
        <div className="guide-card-heading"><div><p className="eyebrow">Primeira semana</p><h3 id="first-week-title">Crie ritmo antes de aumentar a carga</h3></div><Clock3 size={22} /></div>
        <div className="week-plan">
          <article><span>SEG</span><strong>Aula nova</strong><small>Teoria + exemplos</small></article>
          <article><span>TER</span><strong>Escuta</strong><small>Três camadas</small></article>
          <article><span>QUA</span><strong>Aula nova</strong><small>Teoria + fala</small></article>
          <article><span>QUI</span><strong>Revisão</strong><small>Vocabulário ativo</small></article>
          <article><span>SEX</span><strong>Produção</strong><small>Fala + música</small></article>
          <article className="assessment-day"><span>SÁB</span><strong>Avaliação</strong><small>Teste da semana</small></article>
        </div>
      </section>

      <div className="guide-actions">
        <button className="primary-button" type="button" onClick={onStart}><Play size={17} fill="currentColor" /> Começar minha aula</button>
        <button className="secondary-button" type="button" onClick={onOverview}>Ver plano de hoje</button>
      </div>
    </section>
  );
}

function LessonScreen({
  lesson,
  resource,
  tab,
  onTabChange,
  onComplete
}: {
  lesson: Lesson;
  resource: LessonResource;
  tab: LessonTab;
  onTabChange: (tab: LessonTab) => void;
  onComplete: () => void;
}) {
  return (
    <section className="screen-panel lesson-screen" aria-labelledby="lesson-screen-title">
      <div className="screen-hero lesson-hero">
        <div><p className="eyebrow">Aula {lesson.number} · {lesson.focus}</p><h2 id="lesson-screen-title">{lesson.title}</h2><p>{resource.objective}</p></div>
        <div className="lesson-hero-actions">
          <a className="secondary-link" href={getLessonPdfPath(lesson.id)} target="_blank"><Download size={17} /> Baixar apostila</a>
          <button className="primary-button" type="button" onClick={onComplete}><Check size={17} /> Concluir aula</button>
        </div>
      </div>

      <div className="lesson-resource-tabs" aria-label="Recursos da aula">
        {[
          { id: "theory" as LessonTab, label: "Teoria e prática", icon: FileText },
          { id: "listening" as LessonTab, label: "Escuta em camadas", icon: Headphones },
          { id: "speaking" as LessonTab, label: "Desafio de fala", icon: Mic },
          { id: "music" as LessonTab, label: "Música", icon: Music2 }
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={tab === id ? "active" : ""} aria-pressed={tab === id} onClick={() => onTabChange(id)}><Icon size={17} /> {label}</button>
        ))}
      </div>

      {tab === "theory" && (
        <div className="theory-layout">
          <section className="material-card"><p className="eyebrow">Teoria essencial</p><h3>Entenda o padrão</h3><ul>{resource.theory.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section className="material-card"><p className="eyebrow">Inglês em contexto</p><h3>Exemplos úteis</h3><div className="example-list">{resource.examples.map((example) => <span lang="en" key={example}>{example}</span>)}</div></section>
          <section className="material-card vocabulary-card"><p className="eyebrow">Vocabulário ativo</p><h3>Cinco blocos para usar hoje</h3><div className="vocabulary-grid">{resource.vocabulary.map((item) => <article key={item.term}><strong lang="en">{item.term}</strong><span>{item.meaning}</span><small lang="en">{item.example}</small></article>)}</div></section>
          <section className="material-card"><p className="eyebrow">Pós-aula PDP</p><h3>Recupere sem consultar</h3><ol>{resource.practice.map((item) => <li key={item}>{item}</li>)}</ol></section>
        </div>
      )}

      {tab === "listening" && <ListeningPractice listening={resource.listening} />}
      {tab === "speaking" && <SpeakingPractice speaking={resource.speaking} />}
      {tab === "music" && (
        <section className="practice-card music-practice-card">
          <div className="music-art"><Music2 size={34} /></div>
          <div><p className="eyebrow">Música da semana</p><h3>{resource.music.title}</h3><strong>{resource.music.artist}</strong><p>{resource.music.study}</p><a className="primary-link" href={resource.music.url} target="_blank" rel="noreferrer"><Play size={17} fill="currentColor" /> Abrir no YouTube <ExternalLink size={15} /></a></div>
        </section>
      )}
    </section>
  );
}

function ProgressScreen({ course, completion, completedLessons }: { course: Course; completion: number; completedLessons: number }) {
  return (
    <section className="screen-panel progress-screen" aria-labelledby="progress-screen-title">
      <div className="screen-hero compact-hero"><div><p className="eyebrow">Consistência + domínio</p><h2 id="progress-screen-title">Sua evolução em {course.shortTitle}</h2><p>Continue priorizando frequência. Sessões curtas acumulam resultado.</p></div><span className="hero-icon"><Trophy size={25} /></span></div>
      <div className="metric-grid">
        <article><span>Aulas concluídas</span><strong>{completedLessons}</strong><small>de {course.totalLessons}</small></article>
        <article><span>Progresso geral</span><strong>{completion}%</strong><small>trilha atual</small></article>
        <article><span>Sequência</span><strong>16</strong><small>dias de estudo</small></article>
        <article><span>Próxima meta</span><strong>21</strong><small>dias consecutivos</small></article>
      </div>
      <div className="progress-modules">
        {course.modules.map((module) => {
          const done = module.lessons.filter((lesson) => lesson.number <= completedLessons).length;
          const percent = Math.round((done / module.lessons.length) * 100);
          return <article key={module.id}><div><strong>{module.title}</strong><span>{done}/{module.lessons.length} aulas</span></div><div className="progress-track"><span style={{ width: `${percent}%` }} /></div><b>{percent}%</b></article>;
        })}
      </div>
      <div className="study-advice"><Target size={24} /><div><strong>Próxima ação recomendada</strong><p>Complete uma escuta em camadas e um desafio de fala antes de marcar a aula como concluída.</p></div></div>
    </section>
  );
}

function LibraryScreen({ course, onLessonOpen }: { course: Course; onLessonOpen: (lessonId: string) => void }) {
  const lessons = course.modules.flatMap((module) => module.lessons);
  return (
    <section className="screen-panel library-screen" aria-labelledby="library-screen-title">
      <div className="screen-hero compact-hero"><div><p className="eyebrow">Conteúdo para estudar</p><h2 id="library-screen-title">Biblioteca de {course.shortTitle}</h2><p>Baixe as apostilas e leve o curso para seu ritmo de estudo.</p></div><span className="hero-icon"><Library size={25} /></span></div>
      <div className="library-section-heading"><div><p className="eyebrow">Apostilas</p><h3>Um PDF para cada aula publicada</h3></div><span>{lessons.length} materiais</span></div>
      <div className="resource-list">
        {lessons.map((lesson) => (
          <article key={lesson.id}>
            <span className="resource-number">{lesson.number}</span>
            <div><strong>{lesson.title}</strong><small>{lesson.focus} · {lesson.durationMinutes} min</small></div>
            <button type="button" onClick={() => onLessonOpen(lesson.id)}>Estudar</button>
            <a href={getLessonPdfPath(lesson.id)} target="_blank" aria-label={`Baixar apostila da aula ${lesson.number}`}><Download size={17} /> PDF</a>
          </article>
        ))}
      </div>
      <div className="library-two-columns">
        <section><div className="library-section-heading"><div><p className="eyebrow">Playlist do curso</p><h3>Músicas para estudar</h3></div></div><div className="music-library-list">{lessons.map((lesson) => { const music = getLessonResource(lesson.id).music; return <a key={lesson.id} href={music.url} target="_blank" rel="noreferrer"><span><Music2 size={17} /></span><div><strong>{music.title}</strong><small>{music.artist} · Aula {lesson.number}</small></div><ExternalLink size={15} /></a>; })}</div></section>
        <section><div className="library-section-heading"><div><p className="eyebrow">Leitura extensiva</p><h3>3 paradidáticos</h3></div></div><div className="book-library-list">{readingBooks.map((book, index) => <a key={book.title} href={book.url} target="_blank" rel="noreferrer"><span>{index + 1}</span><div><strong>{book.title}</strong><small>{book.author} · {book.level}</small><p>{book.description}</p></div><ExternalLink size={15} /></a>)}</div></section>
      </div>
    </section>
  );
}

export function CourseDashboard({ preview = false, userName, isAdmin = false, initialProgress }: DashboardProps) {
  const [courseId, setCourseId] = useState<CourseId>("immersion");
  const [selectedLessonId, setSelectedLessonId] = useState(initialProgress?.immersion?.lessonId ?? "i-01");
  const [completedByCourse, setCompletedByCourse] = useState<Record<CourseId, number>>(() => ({
    immersion: initialProgress?.immersion?.completed
      ? findLesson(courses.immersion, initialProgress.immersion.lessonId).number
      : 0,
    career: initialProgress?.career?.completed
      ? findLesson(courses.career, initialProgress.career.lessonId).number
      : 0
  }));
  const [positionSeconds, setPositionSeconds] = useState(initialProgress?.immersion?.positionSeconds ?? 0);
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [lessonTab, setLessonTab] = useState<LessonTab>("theory");
  const [mobileLessonsOpen, setMobileLessonsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const course = courses[courseId];
  const selectedLesson = useMemo(() => findLesson(course, selectedLessonId), [course, selectedLessonId]);
  const selectedResource = getLessonResource(selectedLesson.id);
  const completedLessons = completedByCourse[courseId];
  const completion = Math.min(100, Math.round((completedLessons / course.totalLessons) * 100));
  const currentModule = course.modules.find((module) => module.lessons.some((lesson) => lesson.id === selectedLesson.id));
  const currentSectionCopy = sectionCopy[activeSection];

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function persistProgress(nextProgress: StoredProgress) {
    if (preview) { setToast("Demonstração: entre para salvar seu progresso individual."); return; }
    try {
      const response = await fetch("/api/progress", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(nextProgress) });
      if (!response.ok) throw new Error("save_failed");
      setToast("Progresso salvo com segurança.");
    } catch {
      setToast("Não foi possível salvar agora. Tente novamente.");
    }
  }

  function changeCourse(nextCourseId: CourseId) {
    const stored = initialProgress?.[nextCourseId];
    const nextCourse = courses[nextCourseId];
    const fallbackLesson = nextCourse.modules[0]?.lessons[0];
    setCourseId(nextCourseId);
    setSelectedLessonId(stored?.lessonId ?? fallbackLesson.id);
    setPositionSeconds(stored?.positionSeconds ?? 0);
    setLessonTab("theory");
    setMobileLessonsOpen(false);
  }

  function chooseLesson(lessonId: string) {
    setSelectedLessonId(lessonId);
    setPositionSeconds(0);
    setLessonTab("theory");
    setActiveSection("lessons");
    setMobileLessonsOpen(false);
  }

  function openActivity(tab: LessonTab) {
    setLessonTab(tab);
    setActiveSection("lessons");
  }

  function completeCurrentLesson() {
    setCompletedByCourse((current) => ({ ...current, [courseId]: Math.max(current[courseId], selectedLesson.number) }));
    setPositionSeconds(selectedLesson.durationMinutes * 60);
    void persistProgress({ courseId, lessonId: selectedLesson.id, completed: true, positionSeconds: selectedLesson.durationMinutes * 60 });
  }

  const lessonMenu = <LessonMenu course={course} courseId={courseId} selectedLessonId={selectedLesson.id} completion={completion} completedLessons={completedLessons} onCourseChange={changeCourse} onLessonChange={chooseLesson} />;

  return (
    <main className="dashboard-page" data-track={courseId === "immersion" ? "sprint" : "mastery"}>
      <div className="dashboard-shell">
        <aside className="app-sidebar">
          <div className="app-brand"><BrandMark /><span><strong>English</strong><small>Forward</small></span></div>
          <nav className="app-nav" aria-label="Navegação principal">
            {navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={activeSection === id ? "nav-item current" : "nav-item"} aria-current={activeSection === id ? "page" : undefined} onClick={() => setActiveSection(id)}><Icon size={18} />{label}</button>)}
          </nav>
          <div className="streak-card"><Sparkles size={18} /><strong>Sequência: 16 dias</strong><span>Próxima meta: 21 dias</span></div>
        </aside>

        <aside className="lesson-sidebar" aria-label="Menu de aulas">{lessonMenu}</aside>
        {mobileLessonsOpen && <div className="mobile-drawer-backdrop" role="presentation" onClick={() => setMobileLessonsOpen(false)}><aside className="mobile-lesson-drawer" aria-label="Menu de aulas no celular" onClick={(event) => event.stopPropagation()}><LessonMenu course={course} courseId={courseId} selectedLessonId={selectedLesson.id} completion={completion} completedLessons={completedLessons} onCourseChange={changeCourse} onLessonChange={chooseLesson} onClose={() => setMobileLessonsOpen(false)} /></aside></div>}

        <section className="dashboard-content">
          <header className="dashboard-header">
            <div><p className="eyebrow">{currentSectionCopy.eyebrow}</p><h1>{activeSection === "overview" ? `Boa tarde, ${userName}` : currentSectionCopy.title}</h1><p>{activeSection === "overview" ? currentSectionCopy.title : currentSectionCopy.description}</p></div>
            <div className="profile-area">{preview ? <span className="preview-badge"><LockKeyhole size={14} /> Demonstração segura</span> : <>{isAdmin && <Link className="admin-access-link" href="/admin"><Users size={16} /> Gerenciar acessos</Link>}<UserButton /></>}</div>
          </header>

          <nav className="mobile-section-nav" aria-label="Telas do curso">{navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={activeSection === id ? "active" : ""} onClick={() => setActiveSection(id)}><Icon size={17} /><span>{label}</span></button>)}</nav>
          <button className="mobile-lessons-button" type="button" onClick={() => setMobileLessonsOpen(true)}><Menu size={18} /> Abrir aulas <span>Aula {selectedLesson.number} de {course.totalLessons}</span></button>

          {activeSection === "overview" && <OverviewScreen course={course} lesson={selectedLesson} resource={selectedResource} currentModuleTitle={currentModule?.title} completion={completion} completedLessons={completedLessons} positionSeconds={positionSeconds} onContinue={() => openActivity("theory")} onOpenActivity={openActivity} onAssessment={() => setActiveSection("assessments")} />}
          {activeSection === "guide" && <StudyGuideScreen course={course} onStart={() => openActivity("theory")} onOverview={() => setActiveSection("overview")} />}
          {activeSection === "lessons" && <LessonScreen lesson={selectedLesson} resource={selectedResource} tab={lessonTab} onTabChange={setLessonTab} onComplete={completeCurrentLesson} />}
          {activeSection === "assessments" && <WeeklyAssessment lessonTitle={selectedLesson.title} resource={selectedResource} />}
          {activeSection === "progress" && <ProgressScreen course={course} completion={completion} completedLessons={completedLessons} />}
          {activeSection === "library" && <LibraryScreen course={course} onLessonOpen={chooseLesson} />}

          <footer className="security-footer"><ShieldCheck size={16} /> Sessão individual · áudio não armazenado · acesso limitado a cinco pessoas</footer>
        </section>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
