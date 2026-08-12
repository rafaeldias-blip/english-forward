import { Check, LockKeyhole, X } from "lucide-react";
import { courses, type Course, type CourseId } from "@/lib/course-data";

export function LessonMenu({
  course,
  courseId,
  selectedLessonId,
  completion,
  completedLessonIds,
  onCourseChange,
  onLessonChange,
  onClose
}: {
  course: Course;
  courseId: CourseId;
  selectedLessonId: string;
  completion: number;
  completedLessonIds: string[];
  onCourseChange: (courseId: CourseId) => void;
  onLessonChange: (lessonId: string) => void;
  onClose?: () => void;
}) {
  const completed = new Set(completedLessonIds);
  const nextAvailableNumber = completed.size + 1;

  return (
    <>
      <div className="lessons-heading">
        <div><p className="eyebrow">Catálogo beta</p><h2>Aulas publicadas</h2></div>
        {onClose && <button className="mobile-close" type="button" onClick={onClose} aria-label="Fechar menu de aulas"><X size={19} /></button>}
      </div>

      <div className="course-tabs" aria-label="Modalidade do curso">
        {(Object.keys(courses) as CourseId[]).map((id) => (
          <button key={id} type="button" className={courseId === id ? "course-tab active" : "course-tab"} aria-pressed={courseId === id} onClick={() => onCourseChange(id)}>
            <strong>{id === "immersion" ? "Imersão" : "Carreira"}</strong>
            <small>{courses[id].totalLessons} aulas</small>
          </button>
        ))}
      </div>

      <div className="mini-progress">
        <div className="mini-progress-copy"><strong>{course.shortTitle}</strong><span>{completion}%</span></div>
        <div className="progress-track" role="progressbar" aria-label={`Progresso em ${course.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}><span style={{ width: `${completion}%` }} /></div>
      </div>

      <div className="module-list">
        {course.modules.map((module) => {
          const completedInModule = module.lessons.filter((lesson) => completed.has(lesson.id)).length;
          return (
            <section className="module" key={module.id}>
              <div className="module-heading"><span>{module.title}</span><span>{completedInModule}/{module.lessons.length}</span></div>
              <div className="lesson-list">
                {module.lessons.map((lesson) => {
                  const done = completed.has(lesson.id);
                  const current = lesson.id === selectedLessonId;
                  const locked = lesson.number > nextAvailableNumber && !done;
                  return (
                    <button type="button" key={lesson.id} disabled={locked} className={`lesson-row${current ? " current" : ""}${locked ? " locked" : ""}`} aria-current={current ? "step" : undefined} onClick={() => onLessonChange(lesson.id)}>
                      <span className={`lesson-status${done ? " done" : ""}`}>{done ? <Check size={15} /> : locked ? <LockKeyhole size={13} /> : lesson.number}</span>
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
