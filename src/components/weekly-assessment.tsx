"use client";

import { useMemo, useState } from "react";
import { Award, CheckCircle2, RotateCcw } from "lucide-react";
import type { LessonResource } from "@/lib/lesson-resources";

type Question = {
  prompt: string;
  options: string[];
  correct: number;
};

export function WeeklyAssessment({ lessonTitle, resource }: { lessonTitle: string; resource: LessonResource }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number | null>(null);

  const questions = useMemo<Question[]>(() => {
    const [first, second, third] = resource.vocabulary;
    return [
      {
        prompt: `O que significa “${first.term}”?`,
        options: [second.meaning, first.meaning, third.meaning],
        correct: 1
      },
      {
        prompt: `Qual frase usa “${second.term}” corretamente?`,
        options: [first.example, third.example, second.example],
        correct: 2
      },
      {
        prompt: resource.listening.question,
        options: [resource.listening.answer, "Essa informação não aparece no áudio.", "A situação ainda não foi definida."],
        correct: 0
      },
      {
        prompt: "Qual é a frase-modelo do desafio de fala desta aula?",
        options: [resource.examples[0], resource.speaking.target, resource.examples[1]],
        correct: 1
      }
    ];
  }, [resource]);

  function submitAssessment() {
    const correctAnswers = questions.filter((question, index) => answers[index] === question.correct).length;
    setScore(Math.round((correctAnswers / questions.length) * 100));
  }

  function reset() {
    setAnswers({});
    setScore(null);
  }

  return (
    <section className="screen-panel assessment-screen" aria-labelledby="assessment-screen-title">
      <div className="screen-hero compact-hero">
        <div>
          <p className="eyebrow">Avaliação de sábado</p>
          <h2 id="assessment-screen-title">Checkpoint: {lessonTitle}</h2>
          <p>Quatro itens rápidos de vocabulário, contexto, listening e produção.</p>
        </div>
        <span className="hero-icon"><Award size={25} /></span>
      </div>

      {score === null ? (
        <div className="quiz-list">
          {questions.map((question, questionIndex) => (
            <fieldset className="quiz-question" key={question.prompt}>
              <legend><span>{questionIndex + 1}</span>{question.prompt}</legend>
              <div>
                {question.options.map((option, optionIndex) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name={`question-${questionIndex}`}
                      checked={answers[questionIndex] === optionIndex}
                      onChange={() => setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }))}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button className="primary-button assessment-submit" type="button" onClick={submitAssessment} disabled={Object.keys(answers).length !== questions.length}>
            <CheckCircle2 size={18} /> Corrigir avaliação
          </button>
        </div>
      ) : (
        <div className="assessment-result" aria-live="polite">
          <Award size={42} />
          <p className="eyebrow">Resultado imediato</p>
          <strong>{score}%</strong>
          <h3>{score >= 75 ? "Conhecimento confirmado" : "Revisão recomendada"}</h3>
          <p>{score >= 75 ? "Você já pode avançar e revisar esta aula em dois dias." : "Revise a apostila, repita a escuta em camadas e faça uma nova tentativa."}</p>
          <button className="secondary-button" type="button" onClick={reset}><RotateCcw size={17} /> Refazer avaliação</button>
        </div>
      )}
    </section>
  );
}
