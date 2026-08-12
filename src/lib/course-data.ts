export type CourseId = "immersion" | "career";

export type Lesson = {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  durationMinutes: number;
  focus: string;
};

export type CourseModule = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export type Course = {
  id: CourseId;
  tabLabel: string;
  title: string;
  shortTitle: string;
  description: string;
  totalMinutes: number;
  totalLessons: number;
  publicationStatus: "beta";
  modules: CourseModule[];
};

type CourseDefinition = Omit<Course, "totalMinutes" | "totalLessons" | "publicationStatus">;

function defineCourse(course: CourseDefinition): Course {
  const lessons = course.modules.flatMap((module) => module.lessons);
  return {
    ...course,
    totalLessons: lessons.length,
    totalMinutes: lessons.reduce((total, lesson) => total + lesson.durationMinutes, 0),
    publicationStatus: "beta"
  };
}

export const courses: Record<CourseId, Course> = {
  immersion: defineCourse({
    id: "immersion",
    tabLabel: "Imersão · 12 aulas",
    title: "Imersão Inglês do Zero",
    shortTitle: "Imersão do zero",
    description: "Base A1 forte, entrada no A2 e inglês cotidiano desde o primeiro dia.",
    modules: [
      {
        id: "immersion-foundations",
        title: "Módulo 1 · Fundamentos",
        lessons: [
          { id: "i-01", number: 1, title: "Apresentações e cumprimentos", shortTitle: "Apresentações", durationMinutes: 18, focus: "Listening + speaking" },
          { id: "i-02", number: 2, title: "O verbo to be na vida real", shortTitle: "Verbo to be", durationMinutes: 22, focus: "Padrões essenciais" },
          { id: "i-03", number: 3, title: "Perguntas que iniciam conversas", shortTitle: "Perguntas básicas", durationMinutes: 20, focus: "Speaking" },
          { id: "i-04", number: 4, title: "Números, horas e informações pessoais", shortTitle: "Números e horas", durationMinutes: 24, focus: "Listening + recall" }
        ]
      },
      {
        id: "immersion-world",
        title: "Módulo 2 · Mundo ao redor",
        lessons: [
          { id: "i-05", number: 5, title: "Objetos e lugares", shortTitle: "Objetos e lugares", durationMinutes: 20, focus: "Vocabulário ativo" },
          { id: "i-06", number: 6, title: "Pessoas e lugares", shortTitle: "Pessoas e lugares", durationMinutes: 21, focus: "Listening real" },
          { id: "i-07", number: 7, title: "Minha casa e meu bairro", shortTitle: "Casa e bairro", durationMinutes: 24, focus: "Writing + speaking" },
          { id: "i-08", number: 8, title: "Rotina e horários", shortTitle: "Rotina e horários", durationMinutes: 23, focus: "Present simple" },
          { id: "i-09", number: 9, title: "Comida, compras e quantidades", shortTitle: "Comida e compras", durationMinutes: 25, focus: "Inglês real" },
          { id: "i-10", number: 10, title: "Descrevendo o que acontece agora", shortTitle: "Ações do momento", durationMinutes: 22, focus: "Present continuous" }
        ]
      },
      {
        id: "immersion-conversation",
        title: "Módulo 3 · Conversas",
        lessons: [
          { id: "i-11", number: 11, title: "Iniciando uma conversa sem travar", shortTitle: "Iniciar conversas", durationMinutes: 26, focus: "Fluência guiada" },
          { id: "i-12", number: 12, title: "Séries com legenda em inglês", shortTitle: "Séries e contexto", durationMinutes: 28, focus: "Listening A2" }
        ]
      }
    ]
  }),
  career: defineCourse({
    id: "career",
    tabLabel: "Carreira · 10 aulas",
    title: "Inglês para Carreira e Certificações",
    shortTitle: "Inglês para carreira",
    description: "Comunicação profissional, EF SET, TOEIC e situações reais de trabalho.",
    modules: [
      {
        id: "career-profile",
        title: "Módulo 1 · Perfil profissional",
        lessons: [
          { id: "c-01", number: 1, title: "Seu perfil profissional em inglês", shortTitle: "Perfil profissional", durationMinutes: 22, focus: "Speaking" },
          { id: "c-02", number: 2, title: "Apresentando sua experiência", shortTitle: "Sua experiência", durationMinutes: 24, focus: "Speaking + writing" },
          { id: "c-03", number: 3, title: "Currículo e LinkedIn", shortTitle: "CV e LinkedIn", durationMinutes: 28, focus: "Writing" },
          { id: "c-04", number: 4, title: "Entrevistas: perguntas essenciais", shortTitle: "Entrevistas", durationMinutes: 30, focus: "Listening + speaking" }
        ]
      },
      {
        id: "career-work",
        title: "Módulo 2 · Inglês no trabalho",
        lessons: [
          { id: "c-05", number: 5, title: "E-mails claros e profissionais", shortTitle: "E-mails", durationMinutes: 27, focus: "Writing" },
          { id: "c-06", number: 6, title: "Reuniões e opiniões", shortTitle: "Reuniões", durationMinutes: 29, focus: "Speaking" },
          { id: "c-07", number: 7, title: "Apresentações e resultados", shortTitle: "Apresentações", durationMinutes: 32, focus: "Fluência profissional" },
          { id: "c-08", number: 8, title: "Telefonemas e videochamadas", shortTitle: "Chamadas", durationMinutes: 25, focus: "Listening" }
        ]
      },
      {
        id: "career-exams",
        title: "Módulo 3 · EF SET e TOEIC",
        lessons: [
          { id: "c-09", number: 9, title: "Estratégias de listening", shortTitle: "Listening de prova", durationMinutes: 34, focus: "EF SET + TOEIC" },
          { id: "c-10", number: 10, title: "Leitura rápida e contexto", shortTitle: "Reading de prova", durationMinutes: 31, focus: "EF SET + TOEIC" }
        ]
      }
    ]
  })
};

export function findLesson(course: Course, lessonId: string | undefined) {
  const lessons = course.modules.flatMap((module) => module.lessons);
  return lessons.find((lesson) => lesson.id === lessonId);
}

export function getCourseLessons(course: Course) {
  return course.modules.flatMap((module) => module.lessons);
}

export function getFirstLesson(course: Course) {
  const firstLesson = course.modules[0]?.lessons[0];
  if (!firstLesson) throw new Error(`O curso ${course.id} não possui aulas publicadas.`);
  return firstLesson;
}

export function isLessonInCourse(courseId: CourseId, lessonId: string) {
  return Boolean(findLesson(courses[courseId], lessonId));
}

export function getCourseIdForLesson(lessonId: string): CourseId | null {
  for (const courseId of Object.keys(courses) as CourseId[]) {
    if (isLessonInCourse(courseId, lessonId)) return courseId;
  }
  return null;
}

export function formatCourseDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}min`;
}
