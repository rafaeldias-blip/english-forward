"use client";

import { useMemo, useState } from "react";
import { Award, CheckCircle2, RotateCcw } from "lucide-react";
import type { CourseId } from "@/lib/course-data";
import { buildLessonQuiz } from "@/lib/lesson-quiz";
import type { LessonResource } from "@/lib/lesson-resources";

export function LessonQuiz({
  courseId,
  lessonId,
  lessonTitle,
  resource
}: {
  courseId: CourseId;
  lessonId: string;
  lessonTitle: string;
  resource: LessonResource;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [score, setScore] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const questions = useMemo(() => buildLessonQuiz(resource), [resource]);

  async function submitQuiz() {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          lessonId,
          answers: questions.map((question) => ({
            questionId: question.id,
            selectedOptionId: answers[question.id]
          }))
        })
      });
      const result = await response.json() as { score?: number; error?: string };
      if (!response.ok || typeof result.score !== "number") throw new Error(result.error || "Falha ao corrigir.");
      setScore(result.score);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível corrigir agora.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function reset() {
    setAnswers({});
    setScore(null);
    setError(null);
  }

  return (
    <section className="screen-panel assessment-screen" aria-labelledby="assessment-screen-title">
      <div className="screen-hero compact-hero">
        <div>
          <p className="eyebrow">Quiz da aula</p>
          <h2 id="assessment-screen-title">Revisão: {lessonTitle}</h2>
          <p>Quatro questões de vocabulário e uso em contexto. Não é uma avaliação de listening ou speaking.</p>
        </div>
        <span className="hero-icon"><Award size={25} /></span>
      </div>

      {score === null ? (
        <div className="quiz-list">
          {questions.map((question, questionIndex) => (
            <fieldset className="quiz-question" key={question.id}>
              <legend><span>{questionIndex + 1}</span>{question.prompt}</legend>
              <div>
                {question.options.map((option) => (
                  <label key={option.id}>
                    <input
                      type="radio"
                      name={question.id}
                      checked={answers[question.id] === option.id}
                      onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button assessment-submit" type="button" onClick={submitQuiz} disabled={Object.keys(answers).length !== questions.length || isSubmitting}>
            <CheckCircle2 size={18} /> {isSubmitting ? "Corrigindo e salvando..." : "Corrigir quiz"}
          </button>
        </div>
      ) : (
        <div className="assessment-result" aria-live="polite">
          <Award size={42} />
          <p className="eyebrow">Tentativa salva</p>
          <strong>{score}%</strong>
          <h3>{score >= 75 ? "Conhecimento confirmado" : "Revisão recomendada"}</h3>
          <p>{score >= 75 ? "Você pode avançar e revisar esta aula em dois dias." : "Revise a apostila e faça uma nova tentativa quando estiver pronto."}</p>
          <button className="secondary-button" type="button" onClick={reset}><RotateCcw size={17} /> Refazer quiz</button>
        </div>
      )}
    </section>
  );
}
