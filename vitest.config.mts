import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    setupFiles: ["src/test/setup.ts"],
    exclude: ["e2e/**", "node_modules/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: [
        "src/lib/course-data.ts",
        "src/lib/lesson-quiz.ts",
        "src/lib/speaking-match.ts",
        "src/lib/study-streak.ts"
      ],
      thresholds: { lines: 80, functions: 80, branches: 75, statements: 80 }
    }
  }
});
