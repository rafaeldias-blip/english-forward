"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3, BookOpen, CalendarCheck, Compass, LayoutDashboard, Library,
  LogOut, Menu, ShieldCheck, Sparkles, Users
} from "lucide-react";
import { signOutAction } from "@/app/auth/actions";
import { BrandMark } from "@/components/brand-mark";
import { LessonQuiz } from "@/components/lesson-quiz";
import { LessonMenu } from "@/components/dashboard/lesson-menu";
import { MobileLessonDialog } from "@/components/dashboard/mobile-lesson-dialog";
import { MobileSectionDialog } from "@/components/dashboard/mobile-section-dialog";
import { LibraryScreen, LessonScreen, OverviewScreen, ProgressScreen, StudyGuideScreen } from "@/components/dashboard/screens";
import type { DashboardSection, LessonTab } from "@/components/dashboard/types";
import { courses, findLesson, getCourseLessons, getFirstLesson, type CourseId } from "@/lib/course-data";
import type { LessonResource, ReadingBook } from "@/lib/lesson-resources";
import type { CourseProgressSnapshot, StoredProgress } from "@/lib/progress";

type DashboardProps = {
  userName: string;
  greeting: string;
  isAdmin?: boolean;
  initialProgress: Record<CourseId, CourseProgressSnapshot>;
  lessonResources: Record<string, LessonResource>;
  readingBooks: ReadingBook[];
};

const navItems: Array<{ id: DashboardSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "guide", label: "Como começar", icon: Compass },
  { id: "lessons", label: "Minhas aulas", icon: BookOpen },
  { id: "assessments", label: "Quiz da aula", icon: CalendarCheck },
  { id: "progress", label: "Meu progresso", icon: BarChart3 },
  { id: "library", label: "Biblioteca", icon: Library }
];

const sectionCopy: Record<DashboardSection, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "Catálogo beta · Método PDP", title: "Seu próximo passo está pronto", description: "Prática curta, frequente e conectada ao inglês real." },
  guide: { eyebrow: "Primeiros passos", title: "Como começar", description: "Um roteiro simples para estudar com consistência desde o primeiro dia." },
  lessons: { eyebrow: "Aula em andamento", title: "Estude, escute e fale", description: "Teoria objetiva seguida de produção guiada." },
  assessments: { eyebrow: "Revisão da aula", title: "Quiz de vocabulário", description: "Confirme o que aprendeu e descubra o que revisar." },
  progress: { eyebrow: "Evolução individual", title: "Meu progresso", description: "Acompanhe aulas e sessões realmente registradas." },
  library: { eyebrow: "Materiais protegidos", title: "Biblioteca", description: "Apostilas, músicas e leituras paradidáticas." }
};

export function CourseDashboard({ userName, greeting, isAdmin = false, initialProgress, lessonResources, readingBooks }: DashboardProps) {
  const [courseId, setCourseId] = useState<CourseId>("immersion");
  const [selectedLessonByCourse, setSelectedLessonByCourse] = useState<Record<CourseId, string>>({
    immersion: initialProgress.immersion.currentLessonId,
    career: initialProgress.career.currentLessonId
  });
  const [completedByCourse, setCompletedByCourse] = useState<Record<CourseId, string[]>>({
    immersion: initialProgress.immersion.completedLessonIds,
    career: initialProgress.career.completedLessonIds
  });
  const [positionByCourse, setPositionByCourse] = useState<Record<CourseId, number>>({
    immersion: initialProgress.immersion.positionSeconds,
    career: initialProgress.career.positionSeconds
  });
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [lessonTab, setLessonTab] = useState<LessonTab>("theory");
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [mobileLessonsOpen, setMobileLessonsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const pendingStudySeconds = useRef(0);
  const mobileNavigationButtonRef = useRef<HTMLButtonElement>(null);
  const mobileLessonsButtonRef = useRef<HTMLButtonElement>(null);

  const course = courses[courseId];
  const selectedLessonId = selectedLessonByCourse[courseId];
  const selectedLesson = useMemo(() => findLesson(course, selectedLessonId) ?? getFirstLesson(course), [course, selectedLessonId]);
  const selectedResource = lessonResources[selectedLesson.id];
  if (!selectedResource) throw new Error(`Conteúdo não encontrado para a aula ${selectedLesson.id}.`);
  const completedLessonIds = completedByCourse[courseId];
  const completion = Math.round((completedLessonIds.length / course.totalLessons) * 100);
  const positionSeconds = positionByCourse[courseId];
  const currentModule = course.modules.find((module) => module.lessons.some((lesson) => lesson.id === selectedLesson.id));
  const currentSectionCopy = sectionCopy[activeSection];
  const closeMobileNavigation = useCallback(() => setMobileNavigationOpen(false), []);
  const closeMobileLessons = useCallback(() => setMobileLessonsOpen(false), []);

  function selectSection(section: DashboardSection) {
    setActiveSection(section);
    closeMobileNavigation();
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function persistProgress(nextProgress: StoredProgress, studySeconds: number, quiet = false) {
    try {
      const response = await fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...nextProgress, studySeconds })
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || "Falha ao salvar.");
      if (!quiet) setToast("Progresso salvo com segurança.");
      return true;
    } catch (error) {
      if (!quiet) setToast(error instanceof Error ? error.message : "Não foi possível salvar agora.");
      return false;
    }
  }

  const flushStudySession = useCallback(async (quiet = true) => {
    const studySeconds = pendingStudySeconds.current;
    if (studySeconds === 0) return true;
    pendingStudySeconds.current = 0;
    const lesson = findLesson(courses[courseId], selectedLessonByCourse[courseId]) ?? getFirstLesson(courses[courseId]);
    const saved = await persistProgress({
      courseId,
      lessonId: lesson.id,
      completed: completedByCourse[courseId].includes(lesson.id),
      positionSeconds: positionByCourse[courseId]
    }, studySeconds, quiet);
    if (!saved) pendingStudySeconds.current += studySeconds;
    return saved;
  }, [completedByCourse, courseId, positionByCourse, selectedLessonByCourse]);

  useEffect(() => {
    if (activeSection !== "lessons") return;
    const timer = window.setInterval(() => {
      pendingStudySeconds.current += 1;
      setPositionByCourse((current) => ({
        ...current,
        [courseId]: Math.min(selectedLesson.durationMinutes * 60, current[courseId] + 1)
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSection, courseId, selectedLesson.durationMinutes]);

  useEffect(() => {
    if (activeSection !== "lessons") return;
    const timer = window.setInterval(() => void flushStudySession(true), 30_000);
    return () => window.clearInterval(timer);
  }, [activeSection, flushStudySession]);

  function changeCourse(nextCourseId: CourseId) {
    void flushStudySession(true);
    pendingStudySeconds.current = 0;
    setCourseId(nextCourseId);
    setLessonTab("theory");
    closeMobileLessons();
  }

  function chooseLesson(lessonId: string) {
    void flushStudySession(true);
    pendingStudySeconds.current = 0;
    setSelectedLessonByCourse((current) => ({ ...current, [courseId]: lessonId }));
    setPositionByCourse((current) => ({
      ...current,
      [courseId]: initialProgress[courseId].currentLessonId === lessonId ? initialProgress[courseId].positionSeconds : 0
    }));
    setLessonTab("theory");
    setActiveSection("lessons");
    closeMobileLessons();
  }

  async function completeCurrentLesson() {
    if (isSaving) return;
    setIsSaving(true);
    const studySeconds = pendingStudySeconds.current;
    pendingStudySeconds.current = 0;
    const saved = await persistProgress({ courseId, lessonId: selectedLesson.id, completed: true, positionSeconds }, studySeconds);
    if (!saved) {
      pendingStudySeconds.current += studySeconds;
      setIsSaving(false);
      return;
    }

    setCompletedByCourse((current) => ({
      ...current,
      [courseId]: current[courseId].includes(selectedLesson.id) ? current[courseId] : [...current[courseId], selectedLesson.id]
    }));
    const lessons = getCourseLessons(course);
    const nextLesson = lessons[lessons.findIndex((lesson) => lesson.id === selectedLesson.id) + 1];
    if (nextLesson) {
      setSelectedLessonByCourse((current) => ({ ...current, [courseId]: nextLesson.id }));
      setPositionByCourse((current) => ({ ...current, [courseId]: 0 }));
      setLessonTab("theory");
      setToast(`Aula concluída. A aula ${nextLesson.number} está pronta.`);
    } else {
      setToast("Catálogo publicado concluído. Novas aulas serão sinalizadas quando forem lançadas.");
    }
    setIsSaving(false);
  }

  const menuProps = { course, courseId, selectedLessonId: selectedLesson.id, completion, completedLessonIds, onCourseChange: changeCourse, onLessonChange: chooseLesson };
  const streak = initialProgress[courseId];

  return (
    <main className="dashboard-page" data-track={courseId === "immersion" ? "sprint" : "mastery"}>
      <div className="dashboard-shell">
        <aside className="app-sidebar">
          <div className="app-brand"><BrandMark /><span><strong>English</strong><small>Forward</small></span></div>
          <nav className="app-nav" aria-label="Navegação principal">
            {navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={activeSection === id ? "nav-item current" : "nav-item"} aria-current={activeSection === id ? "page" : undefined} onClick={() => selectSection(id)}><Icon size={18} />{label}</button>)}
            {isAdmin && <Link className="nav-item" href="/admin"><Users size={18} />Gerenciar acessos</Link>}
          </nav>
          <div className="streak-card"><Sparkles size={18} /><strong>{streak.currentStreakDays ? `Sequência: ${streak.currentStreakDays} dias` : "Comece sua sequência"}</strong><span>Maior sequência: {streak.longestStreakDays} dias</span></div>
        </aside>

        <aside className="lesson-sidebar" aria-label="Menu de aulas"><LessonMenu {...menuProps} /></aside>
        {mobileLessonsOpen && <MobileLessonDialog onClose={closeMobileLessons} returnFocusRef={mobileLessonsButtonRef}><LessonMenu {...menuProps} onClose={closeMobileLessons} /></MobileLessonDialog>}
        {mobileNavigationOpen && (
          <MobileSectionDialog onClose={closeMobileNavigation} returnFocusRef={mobileNavigationButtonRef}>
            <div className="app-brand mobile-navigation-brand"><BrandMark /><span><strong>English</strong><small>Forward</small></span></div>
            <nav className="app-nav mobile-navigation-links" aria-label="Navegação principal">
              {navItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={activeSection === id ? "nav-item current" : "nav-item"} aria-current={activeSection === id ? "page" : undefined} onClick={() => selectSection(id)}><Icon size={18} />{label}</button>)}
              {isAdmin && <Link className="nav-item" href="/admin" onClick={closeMobileNavigation}><Users size={18} />Gerenciar acessos</Link>}
            </nav>
            <div className="streak-card mobile-navigation-streak"><Sparkles size={18} /><strong>{streak.currentStreakDays ? `Sequência: ${streak.currentStreakDays} dias` : "Comece sua sequência"}</strong><span>Maior sequência: {streak.longestStreakDays} dias</span></div>
            <form className="mobile-navigation-signout" action={signOutAction}><button className="nav-item mobile-sign-out-button" type="submit"><LogOut size={18} />Sair da conta</button></form>
          </MobileSectionDialog>
        )}

        <section className="dashboard-content">
          <button ref={mobileNavigationButtonRef} className="mobile-navigation-toggle" type="button" aria-haspopup="dialog" aria-expanded={mobileNavigationOpen} aria-label="Abrir menu principal" onClick={() => setMobileNavigationOpen(true)}><Menu size={20} /><span>Menu</span></button>
          <header className="dashboard-header"><div><p className="eyebrow">{currentSectionCopy.eyebrow}</p><h1>{activeSection === "overview" ? `${greeting}, ${userName}` : currentSectionCopy.title}</h1><p>{activeSection === "overview" ? currentSectionCopy.title : currentSectionCopy.description}</p></div><div className="profile-area"><form action={signOutAction}><button className="sign-out-button" type="submit" aria-label="Sair da conta"><LogOut size={17} /><span>Sair</span></button></form></div></header>
          <button ref={mobileLessonsButtonRef} className="mobile-lessons-button" type="button" aria-haspopup="dialog" aria-expanded={mobileLessonsOpen} onClick={() => setMobileLessonsOpen(true)}><Menu size={18} /> Abrir aulas <span>Aula {selectedLesson.number} de {course.totalLessons}</span></button>

          {activeSection === "overview" && <OverviewScreen course={course} lesson={selectedLesson} resource={selectedResource} currentModuleTitle={currentModule?.title} completion={completion} completedLessonIds={completedLessonIds} positionSeconds={positionSeconds} onContinue={() => { setLessonTab("theory"); setActiveSection("lessons"); }} onOpenActivity={(tab) => { setLessonTab(tab); setActiveSection("lessons"); }} onQuiz={() => setActiveSection("assessments")} />}
          {activeSection === "guide" && <StudyGuideScreen course={course} onStart={() => { setLessonTab("theory"); setActiveSection("lessons"); }} onOverview={() => setActiveSection("overview")} />}
          {activeSection === "lessons" && <LessonScreen courseId={courseId} lesson={selectedLesson} resource={selectedResource} tab={lessonTab} onTabChange={setLessonTab} onComplete={() => void completeCurrentLesson()} isSaving={isSaving} />}
          {activeSection === "assessments" && <LessonQuiz courseId={courseId} lessonId={selectedLesson.id} lessonTitle={selectedLesson.title} resource={selectedResource} />}
          {activeSection === "progress" && <ProgressScreen course={course} completion={completion} completedLessonIds={completedLessonIds} currentStreakDays={streak.currentStreakDays} longestStreakDays={streak.longestStreakDays} totalStudySeconds={streak.totalStudySeconds} />}
          {activeSection === "library" && <LibraryScreen course={course} lessonResources={lessonResources} readingBooks={readingBooks} onLessonOpen={chooseLesson} />}
          <footer className="security-footer"><ShieldCheck size={16} /> Sessão individual</footer>
        </section>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
