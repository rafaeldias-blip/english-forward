import "server-only";
import { neon } from "@neondatabase/serverless";

export const MAX_ACTIVE_MEMBERS = 5;

export type AccessMember = {
  email: string;
  role: "admin" | "student";
  active: boolean;
  createdAt: string;
};

let schemaPromise: Promise<void> | null = null;

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return null;
  return neon(databaseUrl);
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function initializeSchema(adminEmail: string, initialEmails: string[]) {
  const sql = getSql();
  if (!sql) return;

  await sql`
    CREATE TABLE IF NOT EXISTS course_access_members (
      email TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO course_access_members (email, role, active, created_by)
    VALUES (${adminEmail}, 'admin', TRUE, ${adminEmail})
    ON CONFLICT (email) DO UPDATE SET
      role = 'admin',
      active = TRUE,
      updated_at = NOW()
  `;

  for (const email of initialEmails) {
    await sql`
      INSERT INTO course_access_members (email, role, active, created_by)
      VALUES (${email}, 'student', TRUE, ${adminEmail})
      ON CONFLICT (email) DO NOTHING
    `;
  }
}

export async function prepareAccessMembers(adminEmail: string, initialEmails: string[]) {
  if (!getSql()) return;

  if (!schemaPromise) {
    schemaPromise = initializeSchema(adminEmail, initialEmails).catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }

  await schemaPromise;
}

export async function findAccessMember(
  email: string,
  adminEmail: string,
  initialEmails: string[]
) {
  const normalizedEmail = normalizeEmail(email);
  const sql = getSql();

  if (!sql) {
    return initialEmails.includes(normalizedEmail)
      ? { email: normalizedEmail, role: "student" as const, active: true }
      : null;
  }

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
  const sql = getSql();
  if (!sql) {
    return [adminEmail, ...initialEmails].map((email, index) => ({
      email,
      role: index === 0 ? "admin" as const : "student" as const,
      active: true,
      createdAt: new Date(0).toISOString()
    }));
  }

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
  adminEmail: string,
  initialEmails: string[]
) {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_NOT_CONFIGURED");

  const normalizedEmail = normalizeEmail(email);
  await prepareAccessMembers(adminEmail, initialEmails);

  const existing = await sql`
    SELECT active FROM course_access_members WHERE email = ${normalizedEmail} LIMIT 1
  `;
  if (existing[0]?.active) return;

  const countRows = await sql`
    SELECT COUNT(*)::int AS total FROM course_access_members WHERE active = TRUE
  `;
  if (Number(countRows[0]?.total ?? 0) >= MAX_ACTIVE_MEMBERS) {
    throw new Error("MEMBER_LIMIT_REACHED");
  }

  await sql`
    INSERT INTO course_access_members (email, role, active, created_by, updated_at)
    VALUES (${normalizedEmail}, 'student', TRUE, ${adminEmail}, NOW())
    ON CONFLICT (email) DO UPDATE SET
      role = 'student',
      active = TRUE,
      created_by = ${adminEmail},
      updated_at = NOW()
  `;
}

export async function deactivateAccessMember(
  email: string,
  adminEmail: string,
  initialEmails: string[]
) {
  const normalizedEmail = normalizeEmail(email);
  if (normalizedEmail === adminEmail) throw new Error("ADMIN_CANNOT_BE_REMOVED");

  const sql = getSql();
  if (!sql) throw new Error("DATABASE_NOT_CONFIGURED");
  await prepareAccessMembers(adminEmail, initialEmails);

  await sql`
    UPDATE course_access_members
    SET active = FALSE, updated_at = NOW()
    WHERE email = ${normalizedEmail} AND role <> 'admin'
  `;
}
