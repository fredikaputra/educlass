import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { prisma } from "@/src/lib/prisma";
import { createClient } from "@/src/lib/supabase/server";
import { upsertUserProfile } from "@/src/lib/user-profile";

export const getCurrentUserProfile = cache(async function getCurrentUserProfile() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(`Could not verify Supabase user: ${error.message}`);
  }

  if (!user) {
    redirect("/login");
  }

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
  });

  if (profile) {
    return profile;
  }

  return upsertUserProfile(user);
});
