"use server";

import { updateUserRole } from "@/lib/db/users";
import { revalidatePath } from "next/cache";

export async function updateUserRoleAction(
  userId: string,
  newRole: "admin" | "user"
) {
  try {
    await updateUserRole(userId, newRole);
    revalidatePath(`/dashboard/users`);
    revalidatePath(`/dashboard/users/${userId}`);
    return { ok: true, message: "تم تحديث الدور بنجاح" };
  } catch (err) {
    return { ok: false, message: "فشل تحديث الدور" };
  }
}
