import "server-only";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export function getAllowedUserIds() {
  const ids = (process.env.ALLOWED_USER_IDS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (ids.length > 5) {
    throw new Error("ALLOWED_USER_IDS aceita no máximo cinco usuários.");
  }

  return ids;
}

export function isAuthConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );
}

export async function requireCourseUser() {
  if (!isAuthConfigured()) {
    redirect("/access-denied?reason=configuration");
  }

  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const allowedUserIds = getAllowedUserIds();
  if (allowedUserIds.length === 0 || !allowedUserIds.includes(userId)) {
    redirect("/access-denied?reason=permission");
  }

  return userId;
}

export async function authorizeApiUser() {
  if (!isAuthConfigured()) {
    return { ok: false as const, status: 503, error: "Autenticação ainda não configurada." };
  }

  const { userId } = await auth();
  if (!userId) {
    return { ok: false as const, status: 401, error: "Não autenticado." };
  }

  const allowedUserIds = getAllowedUserIds();
  if (allowedUserIds.length === 0 || !allowedUserIds.includes(userId)) {
    return { ok: false as const, status: 403, error: "Acesso não autorizado." };
  }

  return { ok: true as const, userId };
}
