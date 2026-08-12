"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getInitialStudentEmails, requireAdmin } from "@/lib/access";
import { addAccessMember, deactivateAccessMember } from "@/lib/access-members";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

const emailSchema = z.string().trim().toLowerCase().email().max(254);

function adminRedirect(status: string): never {
  redirect(`/admin?status=${encodeURIComponent(status)}`);
}

export async function addMemberAction(formData: FormData) {
  const admin = await requireAdmin();
  let rate;
  try {
    rate = await checkRateLimit({ scope: "admin:members", subject: admin.userId, limit: 20, windowSeconds: 60 });
  } catch (error) {
    logger.error("admin_rate_limit_failed", error, { actorUserId: admin.userId });
    adminRedirect("database-error");
  }
  if (!rate.allowed) adminRedirect("rate-limit");
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) adminRedirect("invalid-email");

  try {
    await addAccessMember(parsed.data, admin, getInitialStudentEmails());
  } catch (error) {
    if (error instanceof Error && error.message === "MEMBER_LIMIT_REACHED") {
      adminRedirect("limit");
    }
    logger.error("admin_member_add_failed", error, { actorUserId: admin.userId });
    adminRedirect("database-error");
  }

  revalidatePath("/admin");
  adminRedirect("added");
}

export async function removeMemberAction(formData: FormData) {
  const admin = await requireAdmin();
  let rate;
  try {
    rate = await checkRateLimit({ scope: "admin:members", subject: admin.userId, limit: 20, windowSeconds: 60 });
  } catch (error) {
    logger.error("admin_rate_limit_failed", error, { actorUserId: admin.userId });
    adminRedirect("database-error");
  }
  if (!rate.allowed) adminRedirect("rate-limit");
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) adminRedirect("invalid-email");

  try {
    await deactivateAccessMember(parsed.data, admin, getInitialStudentEmails());
  } catch (error) {
    logger.error("admin_member_remove_failed", error, { actorUserId: admin.userId });
    adminRedirect("database-error");
  }

  revalidatePath("/admin");
  adminRedirect("removed");
}
