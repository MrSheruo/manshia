"use server";

import { closePoll } from "@/lib/db/polls";
import { revalidatePath } from "next/cache";

export async function closePollAction(pollId: string) {
  try {
    await closePoll(pollId);
    revalidatePath("/dashboard/polls");
    revalidatePath(`/dashboard/polls/${pollId}`);
    return { ok: true, message: "تم إغلاق الاستطلاع بنجاح" };
  } catch (error) {
    return { ok: false, message: "حدث خطأ أثناء إغلاق الاستطلاع" };
  }
}
