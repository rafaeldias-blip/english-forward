import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { findAccessMember, prepareAccessMembers } from "@/lib/access-members";
import { isDatabaseConfigured } from "@/lib/db";
import { syncCourseUser } from "@/lib/users";

export type CourseIdentity = {
  userId: string;
  email: string;
  firstName: string;
  role: "admin" | "student";
};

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
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );
}

async function getAuthenticatedIdentity() {
  if (!isAuthConfigured()) return null;

  const { userId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  if (!user) return null;

  const primaryEmailRecord = user.emailAddresses.find(
    (item) => item.id === user.primaryEmailAddressId
  ) ?? user.emailAddresses[0];

  if (!primaryEmailRecord || primaryEmailRecord.verification?.status !== "verified") {
    return null;
  }

  return {
    userId,
    email: normalizeEmail(primaryEmailRecord.emailAddress),
    firstName: user.firstName || "Aluno"
  };
}

async function resolveCourseIdentity() {
  const identity = await getAuthenticatedIdentity();
  if (!identity) return null;

  const adminEmail = getAdminEmail();
  if (identity.email === adminEmail) {
    await prepareAccessMembers(adminEmail, getInitialStudentEmails());
    const admin = { ...identity, role: "admin" as const };
    await syncCourseUser(admin);
    return admin;
  }

  const member = await findAccessMember(
    identity.email,
    adminEmail,
    getInitialStudentEmails()
  );

  if (member?.active) {
    const student = { ...identity, role: "student" as const };
    await syncCourseUser(student);
    return student;
  }

  return null;
}

export async function requireCourseUser(): Promise<CourseIdentity> {
  if (!isAuthConfigured() || !isDatabaseConfigured() || !getAdminEmail()) {
    redirect("/access-denied?reason=configuration");
  }

  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const identity = await resolveCourseIdentity();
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

  const { userId } = await auth();
  if (!userId) {
    return { ok: false as const, status: 401, error: "Não autenticado." };
  }

  const identity = await resolveCourseIdentity();
  if (!identity) {
    return { ok: false as const, status: 403, error: "Acesso não autorizado." };
  }

  return { ok: true as const, ...identity };
}
