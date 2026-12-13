"use server";

import { redirect } from "next/navigation";
import { createSupabase } from "@/lib/supabase";

export async function accountStatus() {
  const supabase = await createSupabase();
  if (!supabase) return { configured: false, email: null };
  const { data } = await supabase.auth.getUser();
  return { configured: true, email: data.user?.email ?? null };
}

export async function authenticate(_previous: string, form: FormData) {
  const supabase = await createSupabase();
  if (!supabase) return "Account setup is incomplete. See the README.";

  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || password.length > 72) return "Enter a valid email and password.";

  if (form.get("intent") === "register") {
    if (form.get("adult") !== "on") return "Confirm that you are at least 18 to create an account.";
    if (password.length < 8) return "Use at least eight characters for your password.";
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { adult_attested: true } },
    });
    if (error) return "Could not create the account. Check the details or try signing in.";
    if (!data.session) return "Check your email for a confirmation link.";
  } else {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return "Could not sign in. Check your credentials and confirm your email.";
  }

  redirect("/onboarding?review=1");
}

export async function signOut() {
  const supabase = await createSupabase();
  const result = await supabase?.auth.signOut({ scope: "local" });
  if (result?.error) return "Could not sign out. Please try again.";
  redirect("/");
}
