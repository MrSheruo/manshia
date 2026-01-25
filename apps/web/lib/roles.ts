export type UserRole = "user" | "admin" | "super_admin";

export const isAdminRole = (role?: string | null) =>
  role === "admin" || role === "super_admin";

export const isSuperAdminRole = (role?: string | null) =>
  role === "super_admin";
