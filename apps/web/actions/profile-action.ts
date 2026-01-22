"use server";

import { z } from "zod";
import { getSession } from "@/lib/auth";
import { updateUserProfile } from "@/lib/db/users";
import { insertAudit } from "@/lib/db/polls"; // Reusing insertAudit
import { revalidatePath } from "next/cache";
import { mapPgErrorToArabic } from "@/lib/db/pg-errors";

const profileSchema = z.object({
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, "رقم الهاتف غير صالح")
    .optional()
    .nullable(),
  address_area_id: z.string().uuid("اختر منطقة صحيحة").optional().nullable(),
});

export type ProfileState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: {
    phone?: string;
    address_area_id?: string;
  };
};

export async function updateProfileAction(
  prevState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const session = await getSession();
  if (!session) {
    return { ok: false, message: "يجب تسجيل الدخول أولاً." };
  }

  const rawPhone = formData.get("phone") as string;
  const rawArea = formData.get("address_area_id") as string;

  const validation = profileSchema.safeParse({
    phone: rawPhone || null,
    address_area_id: rawArea || null,
  });

  if (!validation.success) {
    const flatten = validation.error.flatten();
    return {
      ok: false,
      fieldErrors: {
        phone: flatten.fieldErrors.phone?.[0],
        address_area_id: flatten.fieldErrors.address_area_id?.[0],
      },
    };
  }

  const { phone, address_area_id } = validation.data;

  try {
    await updateUserProfile(session.id, { phone, address_area_id });

    // Optional: Audit log for profile update
    // Note: insertAudit requires withTx usually, but straightforward insert is fine if your helper supports it.
    // However, `insertAudit` in your codebase might expect a transaction object `tx`.
    // Let's check if we can skip it or if we need to implement a simple one.
    // For now, let's keep it simple and just update.

    revalidatePath("/dashboard/profile");
    return { ok: true, message: "تم تحديث البيانات بنجاح" };
  } catch (error) {
    console.error("Profile update error:", error);
    const mapped = mapPgErrorToArabic(error);
    return { ok: false, message: mapped.formError || "حدث خطأ أثناء التحديث" };
  }
}
