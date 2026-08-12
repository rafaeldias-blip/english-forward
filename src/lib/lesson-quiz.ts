import type { LessonResource } from "@/lib/lesson-resources";

export type QuizOption = { id: string; label: string };
export type QuizQuestion = { id: string; prompt: string; options: QuizOption[] };
export type QuizAnswer = { questionId: string; selectedOptionId: string };

function vocabularyOptions(resource: LessonResource, field: "meaning" | "example", order: number[]) {
  return order.map((index) => ({ id: `v-${index}`, label: resource.vocabulary[index][field] }));
}

export function buildLessonQuiz(resource: LessonResource): QuizQuestion[] {
  const [first, second, third] = resource.vocabulary;
  return [
    {
      id: "meaning-0",
      prompt: `O que significa “${first.term}”?`,
      options: vocabularyOptions(resource, "meaning", [1, 0, 2])
    },
    {
      id: "example-1",
      prompt: `Qual frase usa “${second.term}” no contexto da aula?`,
      options: vocabularyOptions(resource, "example", [0, 2, 1])
    },
    {
      id: "meaning-2",
      prompt: `Qual é o sentido de “${third.term}”?`,
      options: vocabularyOptions(resource, "meaning", [2, 0, 1])
    },
    {
      id: "example-0",
      prompt: `Qual exemplo corresponde a “${first.term}”?`,
      options: vocabularyOptions(resource, "example", [1, 0, 2])
    }
  ];
}
