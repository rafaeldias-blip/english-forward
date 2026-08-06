"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminEmail, getInitialStudentEmails, requireAdmin } from "@/lib/access";
import { addAccessMember, deactivateAccessMember } from "@/lib/access-members";

const emailSchema = z.string().trim().toLowerCase().email().max(254);

function adminRedirect(status: string): never {
  redirect(`/admin?status=${encodeURIComponent(status)}`);
}

export async function addMemberAction(formData: FormData) {
  await requireAdmin();
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) adminRedirect("invalid-email");

  try {
    await addAccessMember(parsed.data, getAdminEmail(), getInitialStudentEmails());
  } catch (error) {
    if (error instanceof Error && error.message === "MEMBER_LIMIT_REACHED") {
      adminRedirect("limit");
    }
    adminRedirect("database-error");
  }

  revalidatePath("/admin");
  adminRedirect("added");
}

export async function removeMemberAction(formData: FormData) {
  await requireAdmin();
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) adminRedirect("invalid-email");

  try {
    await deactivateAccessMember(parsed.data, getAdminEmail(), getInitialStudentEmails());
  } catch {
    adminRedirect("database-error");
  }

  revalidatePath("/admin");
  adminRedirect("removed");
}
