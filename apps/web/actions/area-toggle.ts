"use server";

import { toggleAreaActive } from "@/lib/db/address";
import { revalidatePath } from "next/cache";

export async function toggleAreaStatusAction(
  id: string,
  currentState: boolean
) {
  try {
    await toggleAreaActive(id, currentState);
    revalidatePath("/dashboard/areas");
    return { ok: true, message: "تم تحديث الحالة بنجاح" };
  } catch (error) {
    return { ok: false, message: "حدث خطأ أثناء التحديث" };
  }
}
