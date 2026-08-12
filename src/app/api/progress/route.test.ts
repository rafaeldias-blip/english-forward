import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { authorizeApiUser, readProgress, writeProgress } = vi.hoisted(() => ({
  authorizeApiUser: vi.fn(),
  readProgress: vi.fn(),
  writeProgress: vi.fn()
}));

vi.mock("@/lib/access", () => ({ authorizeApiUser }));
vi.mock("@/lib/progress", () => ({ readProgress, writeProgress }));
vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ allowed: true, remaining: 10, retryAfterSeconds: 1 })
}));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

import { PUT } from "@/app/api/progress/route";

function request(body: unknown) {
  return new NextRequest("http://localhost/api/progress", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("PUT /api/progress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeApiUser.mockResolvedValue({ ok: true, userId: "user-a", email: "a@example.com", firstName: "A", role: "student" });
  });

  it("não salva quando não há autenticação", async () => {
    authorizeApiUser.mockResolvedValue({ ok: false, status: 401, error: "Não autenticado." });
    const response = await PUT(request({ courseId: "immersion", lessonId: "i-01", completed: true, positionSeconds: 0, studySeconds: 0 }));
    expect(response.status).toBe(401);
    expect(writeProgress).not.toHaveBeenCalled();
  });

  it("rejeita aula de outro curso e aula inexistente", async () => {
    const wrongCourse = await PUT(request({ courseId: "immersion", lessonId: "c-10", completed: true, positionSeconds: 0, studySeconds: 0 }));
    const missingLesson = await PUT(request({ courseId: "immersion", lessonId: "i-99", completed: true, positionSeconds: 0, studySeconds: 0 }));
    expect(wrongCourse.status).toBe(400);
    expect(missingLesson.status).toBe(400);
    expect(writeProgress).not.toHaveBeenCalled();
  });

  it("mantém o usuário da sessão como dono do progresso", async () => {
    writeProgress.mockResolvedValue({ courseId: "immersion", lessonId: "i-01", completed: true, positionSeconds: 10 });
    const response = await PUT(request({ courseId: "immersion", lessonId: "i-01", completed: true, positionSeconds: 10, studySeconds: 5 }));
    expect(response.status).toBe(200);
    expect(writeProgress).toHaveBeenCalledWith("user-a", expect.objectContaining({ lessonId: "i-01" }), 5);
  });
});
