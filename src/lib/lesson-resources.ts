import "server-only";
import contentCatalog from "../../content/lesson-content.json";
import { z } from "zod";
import { courses, getCourseLessons } from "@/lib/course-data";

export type VocabularyItem = {
  term: string;
  meaning: string;
  example: string;
};

export type LessonResource = {
  objective: string;
  theory: string[];
  vocabulary: VocabularyItem[];
  examples: string[];
  practice: string[];
  speaking: {
    prompt: string;
    target: string;
    tip: string;
  };
  listening: {
    text: string;
    translation: string;
    keywords: string[];
    question: string;
    answer: string;
  };
  music: {
    title: string;
    artist: string;
    url: string;
    study: string;
  };
};

export type ReadingBook = {
  title: string;
  author: string;
  level: string;
  description: string;
  url: string;
};

const vocabularySchema = z.object({
  term: z.string().trim().min(1),
  meaning: z.string().trim().min(1),
  example: z.string().trim().min(1)
}).strict();

const lessonResourceSchema = z.object({
  objective: z.string().trim().min(1),
  theory: z.array(z.string().trim().min(1)).min(1),
  vocabulary: z.array(vocabularySchema).min(3),
  examples: z.array(z.string().trim().min(1)).min(2),
  practice: z.array(z.string().trim().min(1)).min(1),
  speaking: z.object({
    prompt: z.string().trim().min(1),
    target: z.string().trim().min(1),
    tip: z.string().trim().min(1)
  }).strict(),
  listening: z.object({
    text: z.string().trim().min(1),
    translation: z.string().trim().min(1),
    keywords: z.array(z.string().trim().min(1)).min(1),
    question: z.string().trim().min(1),
    answer: z.string().trim().min(1)
  }).strict(),
  music: z.object({
    title: z.string().trim().min(1),
    artist: z.string().trim().min(1),
    url: z.string().url(),
    study: z.string().trim().min(1)
  }).strict()
}).strict();

const catalogSchema = z.object({
  books: z.array(z.object({
    title: z.string().trim().min(1),
    author: z.string().trim().min(1),
    level: z.string().trim().min(1),
    description: z.string().trim().min(1),
    url: z.string().url()
  }).strict()).min(1),
  lessons: z.record(z.string(), lessonResourceSchema)
}).strict();

const catalog = catalogSchema.parse(contentCatalog);

const publishedLessonIds = new Set(
  Object.values(courses).flatMap((course) => getCourseLessons(course).map((lesson) => lesson.id))
);
const missingResources = [...publishedLessonIds].filter((lessonId) => !catalog.lessons[lessonId]);
const orphanResources = Object.keys(catalog.lessons).filter((lessonId) => !publishedLessonIds.has(lessonId));

if (missingResources.length || orphanResources.length) {
  throw new Error(
    `Catálogo inconsistente. Sem recurso: ${missingResources.join(", ") || "nenhuma"}. ` +
    `Sem aula correspondente: ${orphanResources.join(", ") || "nenhum"}.`
  );
}

export const readingBooks = catalog.books;
export const lessonResources = catalog.lessons;

export function getLessonResource(lessonId: string) {
  const resource = lessonResources[lessonId];
  if (!resource) throw new Error(`Conteúdo não encontrado para a aula ${lessonId}.`);
  return resource;
}

export function getLessonPdfPath(lessonId: string) {
  if (!publishedLessonIds.has(lessonId)) throw new Error(`Aula inválida: ${lessonId}.`);
  return `/api/materials/${encodeURIComponent(lessonId)}`;
}
