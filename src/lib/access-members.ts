import "server-only";
import { getDatabase } from "@/lib/db";

export const MAX_ACTIVE_MEMBERS = 5;

export type AccessMember = {
  email: string;
  role: "admin" | "student";
  active: boolean;
  createdAt: string;
};

export type AccessActor = {
  userId: string;
  email: string;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function prepareAccessMembers(adminEmail: string, initialEmails: string[]) {
  const sql = getDatabase();
  const emails = [...new Set(initialEmails.map(normalizeEmail))]
    .filter((email) => email && email !== adminEmail)
    .slice(0, MAX_ACTIVE_MEMBERS - 1);

  await sql.transaction((tx) => [
    tx`
      INSERT INTO course_access_members (email, role, active, created_by, updated_at)
      VALUES (${adminEmail}, 'admin', TRUE, ${adminEmail}, NOW())
      ON CONFLICT (email) DO UPDATE SET role = 'admin', active = TRUE, updated_at = NOW()
    `,
    ...emails.map((email) => tx`
      INSERT INTO course_access_members (email, role, active, created_by, updated_at)
      VALUES (${email}, 'student', TRUE, ${adminEmail}, NOW())
      ON CONFLICT (email) DO NOTHING
    `)
  ]);
}

export async function findAccessMember(email: string, adminEmail: string, initialEmails: string[]) {
  const normalizedEmail = normalizeEmail(email);
  const sql = getDatabase();
  await prepareAccessMembers(adminEmail, initialEmails);

  const rows = await sql`
    SELECT email, role, active
    FROM course_access_members
    WHERE email = ${normalizedEmail}
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;

  return {
    email: String(row.email),
    role: row.role === "admin" ? "admin" as const : "student" as const,
    active: Boolean(row.active)
  };
}

export async function listAccessMembers(adminEmail: string, initialEmails: string[]) {
  const sql = getDatabase();
  await prepareAccessMembers(adminEmail, initialEmails);
  const rows = await sql`
    SELECT email, role, active, created_at
    FROM course_access_members
    WHERE active = TRUE
    ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC
  `;

  return rows.map((row) => ({
    email: String(row.email),
    role: row.role === "admin" ? "admin" as const : "student" as const,
    active: Boolean(row.active),
    createdAt: new Date(String(row.created_at)).toISOString()
  })) satisfies AccessMember[];
}

export async function addAccessMember(
  email: string,
  actor: AccessActor,
  initialEmails: string[]
) {
  const normalizedEmail = normalizeEmail(email);
  const sql = getDatabase();
  await prepareAccessMembers(actor.email, initialEmails);

  try {
    await sql.transaction((tx) => [
      tx`
        INSERT INTO course_access_members (email, role, active, created_by, updated_at)
        VALUES (${normalizedEmail}, 'student', TRUE, ${actor.email}, NOW())
        ON CONFLICT (email) DO UPDATE SET
          role = 'student', active = TRUE, created_by = ${actor.email}, updated_at = NOW()
      `,
      tx`
        INSERT INTO access_audit_log (actor_user_id, actor_email, action, target_email)
        VALUES (${actor.userId}, ${actor.email}, 'member_added', ${normalizedEmail})
      `
    ]);
  } catch (error) {
    if (error instanceof Error && error.message.includes("MEMBER_LIMIT_REACHED")) {
      throw new Error("MEMBER_LIMIT_REACHED");
    }
    throw error;
  }
}

export async function deactivateAccessMember(
  email: string,
  actor: AccessActor,
  initialEmails: string[]
) {
  const normalizedEmail = normalizeEmail(email);
  if (normalizedEmail === actor.email) throw new Error("ADMIN_CANNOT_BE_REMOVED");

  const sql = getDatabase();
  await prepareAccessMembers(actor.email, initialEmails);
  await sql.transaction((tx) => [
    tx`
      UPDATE course_access_members
      SET active = FALSE, updated_at = NOW()
      WHERE email = ${normalizedEmail} AND role <> 'admin'
    `,
    tx`
      INSERT INTO access_audit_log (actor_user_id, actor_email, action, target_email)
      VALUES (${actor.userId}, ${actor.email}, 'member_deactivated', ${normalizedEmail})
    `
  ]);
}
