import { describe, expect, it } from "vitest";
import { buildLessonQuiz } from "@/lib/lesson-quiz";
import { getLessonResource } from "@/lib/lesson-resources";
import { calculatePhraseMatch } from "@/lib/speaking-match";
import { calculateStudyStreak } from "@/lib/study-streak";

describe("regras acadêmicas", () => {
  it("calcula correspondência textual sem chamá-la de pronúncia", () => {
    expect(calculatePhraseMatch("Hello my name is Rafael", "Hello, my name is Rafael.")).toBe(100);
    expect(calculatePhraseMatch("Hello Rafael", "Hello, my name is Rafael.")).toBeLessThan(100);
  });

  it("gera um quiz sem chave de correção no objeto público", () => {
    const questions = buildLessonQuiz(getLessonResource("i-01"));
    expect(questions).toHaveLength(4);
    expect(questions.every((question) => !("correct" in question))).toBe(true);
  });

  it("calcula sequência atual e maior sequência com datas reais", () => {
    const result = calculateStudyStreak(
      ["2026-08-12", "2026-08-11", "2026-08-10", "2026-08-06", "2026-08-05"],
      new Date("2026-08-12T12:00:00Z")
    );
    expect(result).toEqual({ current: 3, longest: 3 });
    expect(calculateStudyStreak(["2026-08-01"], new Date("2026-08-12T12:00:00Z")).current).toBe(0);
    expect(calculateStudyStreak([], new Date("2026-08-12T12:00:00Z"))).toEqual({ current: 0, longest: 0 });
    expect(calculateStudyStreak(["2026-08-11", "2026-08-11"], new Date("2026-08-12T12:00:00Z"))).toEqual({ current: 1, longest: 1 });
  });
});
