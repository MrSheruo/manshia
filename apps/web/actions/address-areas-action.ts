"use server";

import { sql } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";

type ActionState =
  | { ok: true; message: string; id: string }
  | { ok: false; message: string };

function asPostgresError(e: unknown): { code?: string; message?: string } {
  if (typeof e === "object" && e !== null) {
    const anyErr = e as any;
    return { code: anyErr.code, message: anyErr.message };
  }
  return {};
}

export async function createAddressAreaAction(
  _prev: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await getSession();
  if (!session) return { ok: false, message: "يجب تسجيل الدخول أولاً." };
  if (!isAdminRole(session.role))
    return { ok: false, message: "غير مصرح لك بهذه العملية." };

  const name_ar = String(formData.get("name_ar") ?? "").trim();

  if (name_ar.length < 2)
    return { ok: false, message: "الاسم عربي مطلوب وبحد أدنى حرفين." };

  try {
    const rows = await sql`
      INSERT INTO address_areas (name_ar, created_by)
      VALUES (${name_ar}, ${session.id})
      RETURNING id
    `;

    const id = rows[0]?.id;
    if (!id) return { ok: false, message: "حدث خطأ غير متوقع أثناء الحفظ." };

    await sql`
      INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta)
      VALUES (
        ${session.id},
        'address_area.create',
        'address_areas',
        ${id},
        ${JSON.stringify({ name_ar })}
      )
    `;

    revalidatePath("/admin/address-areas");
    return { ok: true, message: "تمت إضافة المنطقة بنجاح ✅", id };
  } catch (e) {
    const err = asPostgresError(e);

    // unique violation
    if (err.code === "23505") {
      return { ok: false, message: "هذه المنطقة موجودة بالفعل." };
    }
    return { ok: false, message: "تعذر إضافة المنطقة. حاول مرة أخرى." };
  }
}
