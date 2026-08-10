import contentCatalog from "../../content/lesson-content.json";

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

type ContentCatalog = {
  books: ReadingBook[];
  lessons: Record<string, LessonResource>;
};

const catalog = contentCatalog as ContentCatalog;

export const readingBooks = catalog.books;
export const lessonResources = catalog.lessons;

export function getLessonResource(lessonId: string) {
  return lessonResources[lessonId] ?? lessonResources["i-01"];
}

export function getLessonPdfPath(lessonId: string) {
  return `/apostilas/${lessonId}.pdf`;
}
