"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/src/lib/supabase/server";
import { upsertUserProfile } from "@/src/lib/user-profile";

export async function syncUserProfile(input: unknown = {}) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(`Could not verify Supabase user: ${error.message}`);
  }

  if (!user) {
    throw new Error("Unauthorized");
  }

  return upsertUserProfile(user, input);
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }

  redirect("/login");
}
