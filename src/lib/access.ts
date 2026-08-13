import "server-only";
import { redirect } from "next/navigation";
import { findAccessMember, prepareAccessMembers } from "@/lib/access-members";
import { isDatabaseConfigured } from "@/lib/db";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { syncCourseUser } from "@/lib/users";

export type CourseIdentity = {
  userId: string;
  email: string;
  firstName: string;
  role: "admin" | "student";
};

type AuthenticatedIdentity = Omit<CourseIdentity, "role">;

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function getAdminEmail() {
  return normalizeEmail(process.env.ADMIN_EMAIL || "");
}

export function getInitialStudentEmails() {
  const configured = (process.env.INITIAL_ALLOWED_EMAILS ?? "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);

  return [...new Set(configured)]
    .filter((email) => email !== getAdminEmail())
    .slice(0, 4);
}

export function isAuthConfigured() {
  return isSupabaseAuthConfigured();
}

function getFirstName(metadata: Record<string, unknown>) {
  const candidate = metadata.first_name ?? metadata.full_name ?? metadata.name;
  if (typeof candidate !== "string" || !candidate.trim()) return "Aluno";
  return candidate.trim().split(/\s+/)[0] || "Aluno";
}

async function getAuthenticatedIdentity(): Promise<AuthenticatedIdentity | null> {
  if (!isAuthConfigured()) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;

  if (error || !user?.id || !user.email || !user.email_confirmed_at) return null;

  return {
    userId: user.id,
    email: normalizeEmail(user.email),
    firstName: getFirstName(user.user_metadata)
  };
}

async function resolveCourseIdentity(identity: AuthenticatedIdentity) {
  const adminEmail = getAdminEmail();
  if (identity.email === adminEmail) {
    await prepareAccessMembers(adminEmail, getInitialStudentEmails());
    const canonicalUserId = await syncCourseUser({ ...identity, role: "admin" });
    return { ...identity, userId: canonicalUserId, role: "admin" as const };
  }

  const member = await findAccessMember(
    identity.email,
    adminEmail,
    getInitialStudentEmails()
  );

  if (!member?.active) return null;

  const canonicalUserId = await syncCourseUser({ ...identity, role: "student" });
  return { ...identity, userId: canonicalUserId, role: "student" as const };
}

export async function requireCourseUser(): Promise<CourseIdentity> {
  if (!isAuthConfigured() || !isDatabaseConfigured() || !getAdminEmail()) {
    redirect("/access-denied?reason=configuration");
  }

  const authenticatedIdentity = await getAuthenticatedIdentity();
  if (!authenticatedIdentity) redirect("/sign-in");

  const identity = await resolveCourseIdentity(authenticatedIdentity);
  if (!identity) redirect("/access-denied?reason=permission");
  return identity;
}

export async function requireAdmin(): Promise<CourseIdentity> {
  const identity = await requireCourseUser();
  if (identity.role !== "admin") redirect("/dashboard");
  return identity;
}

export async function authorizeApiUser() {
  if (!isAuthConfigured() || !isDatabaseConfigured() || !getAdminEmail()) {
    return { ok: false as const, status: 503, error: "Aplicação ainda não configurada." };
  }

  const authenticatedIdentity = await getAuthenticatedIdentity();
  if (!authenticatedIdentity) {
    return { ok: false as const, status: 401, error: "Não autenticado." };
  }

  const identity = await resolveCourseIdentity(authenticatedIdentity);
  if (!identity) {
    return { ok: false as const, status: 403, error: "Acesso não autorizado." };
  }

  return { ok: true as const, ...identity };
}
