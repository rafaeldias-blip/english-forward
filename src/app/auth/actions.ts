"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { findAccessMember } from "@/lib/access-members";
import { getAdminEmail, getInitialStudentEmails } from "@/lib/access";
import { getAuthOrigin } from "@/lib/auth-origin";
import { isDatabaseConfigured } from "@/lib/db";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z.string().min(1).max(128);

function normalizeEmail(value: FormDataEntryValue | null) {
  const result = emailSchema.safeParse(value);
  return result.success ? result.data : "";
}

function getPassword(value: FormDataEntryValue | null) {
  const result = passwordSchema.safeParse(value);
  return result.success ? result.data : "";
}

function withQuery(path: string, values: Record<string, string>) {
  const query = new URLSearchParams(values);
  return `${path}?${query.toString()}`;
}

async function isAllowedEmail(email: string) {
  if (!isDatabaseConfigured()) return false;
  const adminEmail = getAdminEmail();
  if (!adminEmail) return false;
  if (email === adminEmail) return true;
  const member = await findAccessMember(email, adminEmail, getInitialStudentEmails());
  return Boolean(member?.active);
}

export async function signInAction(formData: FormData) {
  const email = normalizeEmail(formData.get("email"));
  const password = getPassword(formData.get("password"));
  const next = getSafeRedirect(formData.get("next"));

  if (!email || !password) {
    redirect(withQuery("/sign-in", { error: "required", next }));
  }
  if (!isSupabaseAuthConfigured()) {
    redirect(withQuery("/sign-in", { error: "configuration", next }));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(withQuery("/sign-in", { error: "credentials", next }));
  redirect(next);
}

export async function signUpAction(formData: FormData) {
  const firstNameValue = formData.get("firstName");
  const firstName = typeof firstNameValue === "string"
    ? firstNameValue.trim().slice(0, 80).split(/\s+/)[0]
    : "";
  const email = normalizeEmail(formData.get("email"));
  const password = getPassword(formData.get("password"));
  const confirmPassword = getPassword(formData.get("confirmPassword"));

  if (!firstName || !email || !password) redirect("/sign-up?error=required");
  if (password.length < 8 || password.length > 128) redirect("/sign-up?error=password-length");
  if (password !== confirmPassword) redirect("/sign-up?error=password-match");
  if (!isSupabaseAuthConfigured() || !isDatabaseConfigured() || !getAdminEmail()) {
    redirect("/sign-up?error=configuration");
  }

  const allowed = await isAllowedEmail(email);
  if (!allowed) redirect("/sign-up?error=permission");

  const origin = await getAuthOrigin();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { first_name: firstName },
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`
    }
  });

  if (error) {
    const errorCode = error.code === "over_email_send_rate_limit" ? "email-rate" : "signup";
    redirect(`/sign-up?error=${errorCode}`);
  }
  if (data.session) redirect("/dashboard");
  redirect("/sign-in?status=check-email");
}

export async function requestPasswordResetAction(formData: FormData) {
  const email = normalizeEmail(formData.get("email"));
  if (!email) redirect("/forgot-password?error=required");

  if (
    isSupabaseAuthConfigured() &&
    isDatabaseConfigured() &&
    getAdminEmail() &&
    (await isAllowedEmail(email))
  ) {
    const origin = await getAuthOrigin();
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`
    });
    if (error?.code === "over_email_send_rate_limit") {
      redirect("/forgot-password?error=email-rate");
    }
  }

  // The same response prevents disclosing which emails have access.
  redirect("/forgot-password?status=check-email");
}

export async function updatePasswordAction(formData: FormData) {
  const password = getPassword(formData.get("password"));
  const confirmPassword = getPassword(formData.get("confirmPassword"));
  if (password.length < 8 || password.length > 128) redirect("/reset-password?error=password-length");
  if (password !== confirmPassword) redirect("/reset-password?error=password-match");
  if (!isSupabaseAuthConfigured()) redirect("/reset-password?error=configuration");

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) redirect("/sign-in?error=reset-session");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/sign-in?error=reset-session");
  redirect("/dashboard");
}

export async function signOutAction() {
  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/sign-in?status=signed-out");
}
