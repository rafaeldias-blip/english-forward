import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("contrato das migrations", () => {
  const migration = readFileSync(path.join(process.cwd(), "db", "migrations", "202608120001_academic_history.sql"), "utf8");

  it("mantém progresso separado por usuário, curso e aula", () => {
    expect(migration).toMatch(/PRIMARY KEY \(user_id, course_id, lesson_id\)/);
  });

  it("garante o limite de membros dentro da transação do banco", () => {
    expect(migration).toContain("pg_advisory_xact_lock");
    expect(migration).toContain("MEMBER_LIMIT_REACHED");
    expect(migration).toContain("course_access_members_limit_trigger");
  });

  it("inclui o histórico acadêmico e a auditoria pedidos", () => {
    for (const table of ["users", "course_enrollments", "lesson_progress", "study_sessions", "assessment_attempts", "assessment_answers", "speaking_attempts", "access_audit_log"]) {
      expect(migration).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
  });
});
