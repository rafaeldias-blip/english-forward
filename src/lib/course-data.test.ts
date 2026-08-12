import { describe, expect, it } from "vitest";
import { courses, findLesson, formatCourseDuration, getCourseIdForLesson, getCourseLessons, getFirstLesson, isLessonInCourse, type Course } from "@/lib/course-data";
import { getLessonResource } from "@/lib/lesson-resources";

describe("catálogo publicado", () => {
  it("deriva os totais das aulas cadastradas", () => {
    for (const course of Object.values(courses)) {
      const lessons = getCourseLessons(course);
      expect(course.totalLessons).toBe(lessons.length);
      expect(course.totalMinutes).toBe(lessons.reduce((total, lesson) => total + lesson.durationMinutes, 0));
    }
    expect(courses.immersion.totalLessons).toBe(12);
    expect(courses.career.totalLessons).toBe(10);
    expect(formatCourseDuration(125)).toBe("2h 5min");
    expect(formatCourseDuration(120)).toBe("2h");
  });

  it("rejeita aula inexistente e combinações de outro curso", () => {
    expect(isLessonInCourse("immersion", "i-01")).toBe(true);
    expect(isLessonInCourse("immersion", "c-10")).toBe(false);
    expect(isLessonInCourse("career", "i-02")).toBe(false);
    expect(isLessonInCourse("immersion", "i-99")).toBe(false);
    expect(getCourseIdForLesson("c-10")).toBe("career");
    expect(getCourseIdForLesson("unknown")).toBeNull();
    expect(findLesson(courses.immersion, undefined)).toBeUndefined();
    expect(getFirstLesson(courses.immersion).id).toBe("i-01");
  });

  it("falha cedo quando um curso não tem aulas", () => {
    const emptyCourse: Course = { ...courses.immersion, totalLessons: 0, totalMinutes: 0, modules: [] };
    expect(() => getFirstLesson(emptyCourse)).toThrow(/não possui aulas publicadas/);
  });

  it("não mascara conteúdo ausente com a primeira aula", () => {
    expect(() => getLessonResource("i-99")).toThrow(/Conteúdo não encontrado/);
  });
});
