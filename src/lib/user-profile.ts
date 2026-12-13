import { z } from "zod";
import type { User as SupabaseUser } from "@supabase/supabase-js";

import { prisma } from "@/src/lib/prisma";

const profileOverridesSchema = z
  .object({
    fullName: z.string().trim().min(1).max(255).optional(),
    role: z.enum(["LECTURER", "STUDENT"]).optional(),
  })
  .strict();

const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(255),
  role: z.enum(["LECTURER", "STUDENT"]),
});

export async function upsertUserProfile(user: SupabaseUser, input: unknown = {}) {
  const overrides = profileOverridesSchema.safeParse(input);

  if (!overrides.success) {
    throw new Error(`Invalid user profile input: ${overrides.error.message}`);
  }

  const profile = profileSchema.safeParse({
    fullName: overrides.data.fullName ?? user.user_metadata.fullName,
    role: overrides.data.role ?? user.user_metadata.role,
  });

  if (!profile.success) {
    throw new Error(`Invalid Supabase user profile: ${profile.error.message}`);
  }

  const email = z.email().safeParse(user.email);

  if (!email.success) {
    throw new Error("Authenticated Supabase user must have a valid email");
  }

  return prisma.user.upsert({
    where: { id: user.id },
    update: {
      email: email.data,
      fullName: profile.data.fullName,
      role: profile.data.role,
    },
    create: {
      id: user.id,
      email: email.data,
      fullName: profile.data.fullName,
      role: profile.data.role,
    },
  });
}
