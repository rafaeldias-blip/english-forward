import {
  BookOpen, ChevronRight, Clock3, Compass, Download, ExternalLink, FileText,
  Headphones, Library, Mic, Music2, Play, Repeat2, Target, Trophy
} from "lucide-react";
import type { Course, CourseId, Lesson } from "@/lib/course-data";
import { formatCourseDuration, getCourseLessons } from "@/lib/course-data";
import type { LessonResource, ReadingBook } from "@/lib/lesson-resources";
import { ListeningPractice } from "@/components/listening-practice";
import { SpeakingPractice } from "@/components/speaking-practice";
import type { LessonTab } from "@/components/dashboard/types";

function formatPosition(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function materialHref(lessonId: string) {
  return `/api/materials/${encodeURIComponent(lessonId)}`;
}

export function OverviewScreen({
  course, lesson, resource, currentModuleTitle, completion, completedLessonIds,
  positionSeconds, onContinue, onOpenActivity, onQuiz
}: {
  course: Course; lesson: Lesson; resource: LessonResource; currentModuleTitle?: string;
  completion: number; completedLessonIds: string[]; positionSeconds: number;
  onContinue: () => void; onOpenActivity: (tab: LessonTab) => void; onQuiz: () => void;
}) {
  const completed = new Set(completedLessonIds);
  const completedMinutes = getCourseLessons(course)
    .filter((item) => completed.has(item.id))
    .reduce((total, item) => total + item.durationMinutes, 0);

  return (
    <>
      <section className="overall-progress" aria-labelledby="overall-progress-title">
        <div className="overall-progress-top">
          <div><p className="eyebrow">Sua evolução</p><h2 id="overall-progress-title">{course.title}</h2><p>{completed.size} de {course.totalLessons} aulas · {formatCourseDuration(completedMinutes)} de {formatCourseDuration(course.totalMinutes)} publicados</p></div>
          <strong>{completion}%</strong>
        </div>
        <div className="progress-track large" role="progressbar" aria-label="Progresso geral do curso" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><span style={{ width: `${completion}%` }} /></div>
      </section>

      <div className="pdp-ribbon" aria-label="Etapas do método PDP">
        <span><b>01</b><strong>Presentation</strong><small>Entenda</small></span><ChevronRight aria-hidden="true" size={17} />
        <span><b>02</b><strong>Practice</strong><small>Pratique</small></span><ChevronRight aria-hidden="true" size={17} />
        <span><b>03</b><strong>Production</strong><small>Produza</small></span>
      </div>

      <section className="resume-card" aria-labelledby="resume-title">
        <div className="resume-glow" />
        <div className="resume-copy">
          <p className="resume-kicker"><BookOpen size={16} /> Próxima aula disponível</p>
          <h2 id="resume-title">{lesson.title}</h2>
          <p>{currentModuleTitle} · Aula {lesson.number} · {positionSeconds > 0 ? `${formatPosition(positionSeconds)} de estudo registrados` : "Ainda não iniciada"}</p>
          <div className="resume-meta"><span><Headphones size={16} /> {lesson.focus}</span><span><Clock3 size={16} /> {lesson.durationMinutes} minutos estimados</span></div>
        </div>
        <button className="continue-button" type="button" onClick={onContinue}><Play size={17} fill="currentColor" /> {positionSeconds > 0 ? "Retomar aula" : "Começar aula"}</button>
      </section>

      <div className="dashboard-grid">
        <section className="content-panel today-panel">
          <div className="panel-heading"><div><p className="eyebrow">Método PDP</p><h2>Plano sugerido</h2><p>{resource.objective}</p></div><span className="time-pill">32 min estimados</span></div>
          <div className="task-list">
            {[
              { icon: Headphones, title: "Escuta em camadas", detail: "Três passagens com voz sintetizada", time: "8 min", tab: "listening" as LessonTab },
              { icon: Mic, title: "Correspondência de frase", detail: "Transcrição e comparação de palavras", time: "9 min", tab: "speaking" as LessonTab },
              { icon: Repeat2, title: "Teoria + recall PDP", detail: "Exemplos e recuperação ativa", time: "5 min", tab: "theory" as LessonTab },
              { icon: Music2, title: "Música da aula", detail: `${resource.music.title} · ${resource.music.artist}`, time: "10 min", tab: "music" as LessonTab }
            ].map(({ icon: Icon, title, detail, time, tab }) => (
              <button className="task-row" type="button" key={title} onClick={() => onOpenActivity(tab)}>
                <span className="task-icon"><Icon size={18} /></span><span className="task-copy"><strong>{title}</strong><span>{detail}</span></span><span className="task-time">{time}</span><ChevronRight className="task-arrow" size={17} />
              </button>
            ))}
          </div>
        </section>

        <aside className="content-panel assessment-panel">
          <span className="assessment-kicker">Revisão da aula</span>
          <h2>Quiz da aula {lesson.number}</h2>
          <p>Quatro questões de vocabulário e uso em contexto, corrigidas e salvas no servidor.</p>
          <div className="assessment-parts"><span>Vocabulário <strong>3 itens</strong></span><span>Contexto <strong>1 item</strong></span></div>
          <button className="assessment-button" type="button" onClick={onQuiz}>Iniciar quiz <ChevronRight size={17} /></button>
        </aside>
      </div>
    </>
  );
}

export function StudyGuideScreen({ course, onStart, onOverview }: { course: Course; onStart: () => void; onOverview: () => void }) {
  return (
    <section className="screen-panel guide-screen" aria-labelledby="guide-screen-title">
      <div className="screen-hero compact-hero guide-hero"><div><p className="eyebrow">Comece com clareza</p><h2 id="guide-screen-title">Seu primeiro estudo no English Forward</h2><p>Siga esta ordem na primeira semana. Avance uma aula por vez e use o quiz para revisar.</p></div><span className="hero-icon"><Compass size={25} /></span></div>
      <div className="guide-layout">
        <section className="guide-card guide-steps-card">
          <div className="guide-card-heading"><div><p className="eyebrow">Primeira sessão</p><h3>Faça nesta ordem</h3></div><span className={course.id === "immersion" ? "track-label sprint" : "track-label mastery"}>{course.totalLessons} aulas publicadas</span></div>
          <ol className="getting-started-steps">
            <li><span>1</span><div><strong>Abra “Minhas aulas”</strong><p>Comece pela aula disponível. As próximas são liberadas em sequência.</p></div></li>
            <li><span>2</span><div><strong>Presentation: entenda</strong><p>Leia a teoria e observe os exemplos que você realmente usaria.</p></div></li>
            <li><span>3</span><div><strong>Practice: escute e repita</strong><p>Faça as três camadas de escuta e repita uma frase curta sem olhar.</p></div></li>
            <li><span>4</span><div><strong>Production: fale</strong><p>Compare as palavras reconhecidas com a frase-modelo, sem confundir isso com análise fonética.</p></div></li>
            <li><span>5</span><div><strong>Conclua e revise</strong><p>Marque a aula como concluída e faça o quiz de vocabulário e contexto.</p></div></li>
          </ol>
        </section>
        <aside className="guide-card daily-routine" aria-labelledby="daily-routine-title">
          <p className="eyebrow">Rotina recomendada</p><h3 id="daily-routine-title">35 minutos por sessão</h3>
          <div className="routine-list"><span><b>05</b><div><strong>Preparar</strong><small>Revisar a aula anterior</small></div></span><span><b>15</b><div><strong>Aprender</strong><small>Teoria e exemplos</small></div></span><span><b>10</b><div><strong>Praticar</strong><small>Escuta e fala guiadas</small></div></span><span><b>05</b><div><strong>Recordar</strong><small>Falar sem consultar</small></div></span></div>
          <div className="guide-tip"><Headphones size={20} /><p>Use fones e estude em voz alta. O microfone só é acessado quando você inicia o desafio.</p></div>
        </aside>
      </div>
      <section className="guide-card first-week" aria-labelledby="first-week-title"><div className="guide-card-heading"><div><p className="eyebrow">Primeira semana</p><h3 id="first-week-title">Crie ritmo antes de aumentar a carga</h3></div><Clock3 size={22} /></div><div className="week-plan"><article><span>SEG</span><strong>Aula nova</strong><small>Teoria + exemplos</small></article><article><span>TER</span><strong>Escuta</strong><small>Três camadas</small></article><article><span>QUA</span><strong>Aula nova</strong><small>Teoria + fala</small></article><article><span>QUI</span><strong>Revisão</strong><small>Vocabulário ativo</small></article><article><span>SEX</span><strong>Produção</strong><small>Fala + música</small></article><article className="assessment-day"><span>SÁB</span><strong>Quiz opcional</strong><small>Revisão das aulas</small></article></div></section>
      <div className="guide-actions"><button className="primary-button" type="button" onClick={onStart}><Play size={17} fill="currentColor" /> Começar minha aula</button><button className="secondary-button" type="button" onClick={onOverview}>Ver plano sugerido</button></div>
    </section>
  );
}

export function LessonScreen({ courseId, lesson, resource, tab, onTabChange, onComplete, isSaving }: { courseId: CourseId; lesson: Lesson; resource: LessonResource; tab: LessonTab; onTabChange: (tab: LessonTab) => void; onComplete: () => void; isSaving: boolean }) {
  return (
    <section className="screen-panel lesson-screen" aria-labelledby="lesson-screen-title">
      <div className="screen-hero lesson-hero"><div><p className="eyebrow">Aula {lesson.number} · {lesson.focus}</p><h2 id="lesson-screen-title">{lesson.title}</h2><p>{resource.objective}</p></div><div className="lesson-hero-actions"><a className="secondary-link" href={materialHref(lesson.id)} target="_blank"><Download size={17} /> Abrir apostila</a><button className="primary-button" type="button" onClick={onComplete} disabled={isSaving}>{isSaving ? "Salvando..." : "Concluir aula"}</button></div></div>
      <div className="lesson-resource-tabs" aria-label="Recursos da aula">{[{ id: "theory" as LessonTab, label: "Teoria e prática", icon: FileText }, { id: "listening" as LessonTab, label: "Escuta em camadas", icon: Headphones }, { id: "speaking" as LessonTab, label: "Frase-modelo", icon: Mic }, { id: "music" as LessonTab, label: "Música", icon: Music2 }].map(({ id, label, icon: Icon }) => <button key={id} type="button" className={tab === id ? "active" : ""} aria-pressed={tab === id} onClick={() => onTabChange(id)}><Icon size={17} /> {label}</button>)}</div>
      {tab === "theory" && <div className="theory-layout"><section className="material-card"><p className="eyebrow">Teoria essencial</p><h3>Entenda o padrão</h3><ul>{resource.theory.map((item) => <li key={item}>{item}</li>)}</ul></section><section className="material-card"><p className="eyebrow">Inglês em contexto</p><h3>Exemplos úteis</h3><div className="example-list">{resource.examples.map((example) => <span lang="en" key={example}>{example}</span>)}</div></section><section className="material-card vocabulary-card"><p className="eyebrow">Vocabulário ativo</p><h3>Cinco blocos para usar hoje</h3><div className="vocabulary-grid">{resource.vocabulary.map((item) => <article key={item.term}><strong lang="en">{item.term}</strong><span>{item.meaning}</span><small lang="en">{item.example}</small></article>)}</div></section><section className="material-card"><p className="eyebrow">Pós-aula PDP</p><h3>Recupere sem consultar</h3><ol>{resource.practice.map((item) => <li key={item}>{item}</li>)}</ol></section></div>}
      {tab === "listening" && <ListeningPractice listening={resource.listening} />}
      {tab === "speaking" && <SpeakingPractice courseId={courseId} lessonId={lesson.id} speaking={resource.speaking} />}
      {tab === "music" && <section className="practice-card music-practice-card"><div className="music-art"><Music2 size={34} /></div><div><p className="eyebrow">Música da aula</p><h3>{resource.music.title}</h3><strong>{resource.music.artist}</strong><p>{resource.music.study}</p><a className="primary-link" href={resource.music.url} target="_blank" rel="noreferrer"><Play size={17} fill="currentColor" /> Abrir no YouTube <ExternalLink size={15} /></a></div></section>}
    </section>
  );
}

export function ProgressScreen({ course, completion, completedLessonIds, currentStreakDays, longestStreakDays, totalStudySeconds }: { course: Course; completion: number; completedLessonIds: string[]; currentStreakDays: number; longestStreakDays: number; totalStudySeconds: number }) {
  const completed = new Set(completedLessonIds);
  return <section className="screen-panel progress-screen" aria-labelledby="progress-screen-title"><div className="screen-hero compact-hero"><div><p className="eyebrow">Dados reais de estudo</p><h2 id="progress-screen-title">Sua evolução em {course.shortTitle}</h2><p>As métricas abaixo vêm das aulas e sessões registradas na sua conta.</p></div><span className="hero-icon"><Trophy size={25} /></span></div><div className="metric-grid"><article><span>Aulas concluídas</span><strong>{completed.size}</strong><small>de {course.totalLessons}</small></article><article><span>Progresso geral</span><strong>{completion}%</strong><small>catálogo publicado</small></article><article><span>Sequência atual</span><strong>{currentStreakDays}</strong><small>dias de estudo</small></article><article><span>Maior sequência</span><strong>{longestStreakDays}</strong><small>{formatPosition(totalStudySeconds)} estudados</small></article></div><div className="progress-modules">{course.modules.map((module) => { const done = module.lessons.filter((lesson) => completed.has(lesson.id)).length; const percent = Math.round((done / module.lessons.length) * 100); return <article key={module.id}><div><strong>{module.title}</strong><span>{done}/{module.lessons.length} aulas</span></div><div className="progress-track"><span style={{ width: `${percent}%` }} /></div><b>{percent}%</b></article>; })}</div><div className="study-advice"><Target size={24} /><div><strong>Próxima ação recomendada</strong><p>Complete uma escuta em camadas e a comparação de frase antes de marcar a aula como concluída.</p></div></div></section>;
}

export function LibraryScreen({ course, lessonResources, readingBooks, onLessonOpen }: { course: Course; lessonResources: Record<string, LessonResource>; readingBooks: ReadingBook[]; onLessonOpen: (lessonId: string) => void }) {
  const lessons = getCourseLessons(course);
  return <section className="screen-panel library-screen" aria-labelledby="library-screen-title"><div className="screen-hero compact-hero"><div><p className="eyebrow">Conteúdo protegido</p><h2 id="library-screen-title">Biblioteca de {course.shortTitle}</h2><p>As apostilas são entregues somente dentro da sua sessão autenticada.</p></div><span className="hero-icon"><Library size={25} /></span></div><div className="library-section-heading"><div><p className="eyebrow">Apostilas</p><h3>Um PDF para cada aula publicada</h3></div><span>{lessons.length} materiais</span></div><div className="resource-list">{lessons.map((lesson) => <article key={lesson.id}><span className="resource-number">{lesson.number}</span><div><strong>{lesson.title}</strong><small>{lesson.focus} · {lesson.durationMinutes} min</small></div><button type="button" onClick={() => onLessonOpen(lesson.id)}>Estudar</button><a href={materialHref(lesson.id)} target="_blank" aria-label={`Abrir apostila da aula ${lesson.number}`}><Download size={17} /> PDF</a></article>)}</div><div className="library-two-columns"><section><div className="library-section-heading"><div><p className="eyebrow">Playlist do curso</p><h3>Músicas para estudar</h3></div></div><div className="music-library-list">{lessons.map((lesson) => { const music = lessonResources[lesson.id]?.music; if (!music) return null; return <a key={lesson.id} href={music.url} target="_blank" rel="noreferrer"><span><Music2 size={17} /></span><div><strong>{music.title}</strong><small>{music.artist} · Aula {lesson.number}</small></div><ExternalLink size={15} /></a>; })}</div></section><section><div className="library-section-heading"><div><p className="eyebrow">Leitura extensiva</p><h3>3 paradidáticos</h3></div></div><div className="book-library-list">{readingBooks.map((book, index) => <a key={book.title} href={book.url} target="_blank" rel="noreferrer"><span>{index + 1}</span><div><strong>{book.title}</strong><small>{book.author} · {book.level}</small><p>{book.description}</p></div><ExternalLink size={15} /></a>)}</div></section></div></section>;
}
