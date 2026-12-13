"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { UserRole } from "@/src/generated/prisma/client";

const UserRoleContext = createContext<UserRole | null>(null);

export function UserRoleProvider({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  return <UserRoleContext.Provider value={role}>{children}</UserRoleContext.Provider>;
}

export function useUserRole(): UserRole | null {
  return useContext(UserRoleContext);
}
