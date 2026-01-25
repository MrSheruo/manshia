"use server";

import { sql } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";

type VoteType = "single_choice" | "points_allocation";

type ActionState =
  | { ok: true; message: string; pollId: string }
  | { ok: false; message: string };

function asPostgresError(e: unknown): { code?: string; message?: string } {
  if (typeof e === "object" && e !== null) {
    const anyErr = e as any;
    return { code: anyErr.code, message: anyErr.message };
  }
  return {};
}

export async function createPollAction(
  _prev: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await getSession();
  if (!session) return { ok: false, message: "يجب تسجيل الدخول أولاً." };
  if (!isAdminRole(session.role))
    return { ok: false, message: "غير مصرح لك بهذه العملية." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const vote_type = String(
    formData.get("vote_type") ?? "single_choice"
  ) as VoteType;

  const rawPointsTotal = String(formData.get("points_total") ?? "").trim();
  const points_total =
    vote_type === "points_allocation" ? Number(rawPointsTotal || 0) : null;

  const options = formData
    .getAll("options")
    .map((x) => String(x).trim())
    .filter(Boolean);

  if (title.length < 3)
    return { ok: false, message: "عنوان الاستطلاع مطلوب (3 أحرف على الأقل)." };
  if (options.length < 2)
    return { ok: false, message: "أضف خيارين على الأقل." };

  if (vote_type === "points_allocation") {
    if (!Number.isFinite(points_total) || (points_total ?? 0) <= 0) {
      return {
        ok: false,
        message: "إجمالي النقاط مطلوب ويجب أن يكون أكبر من صفر.",
      };
    }
  }

  try {
    // Transaction
    await sql`BEGIN`;

    const pollRows = await sql`
      INSERT INTO polls (title, description, vote_type, points_total, created_by)
      VALUES (${title}, ${description}, ${vote_type}, ${points_total}, ${session.id})
      RETURNING id
    `;
    const pollId = pollRows[0]?.id;
    if (!pollId) {
      await sql`ROLLBACK`;
      return { ok: false, message: "تعذر إنشاء الاستطلاع." };
    }

    // Insert options with sort order
    for (let i = 0; i < options.length; i++) {
      await sql`
        INSERT INTO poll_options (poll_id, label, sort_order)
        VALUES (${pollId}, ${options[i]}, ${i})
      `;
    }

    await sql`
      INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta)
      VALUES (
        ${session.id},
        'poll.create',
        'polls',
        ${pollId},
        ${JSON.stringify({ title, vote_type, optionsCount: options.length })}
      )
    `;

    await sql`COMMIT`;

    revalidatePath("/admin/polls");
    return { ok: true, message: "تم إنشاء الاستطلاع بنجاح ✅", pollId };
  } catch (e) {
    try {
      await sql`ROLLBACK`;
    } catch {}

    const err = asPostgresError(e);
    // check violations etc if needed
    return {
      ok: false,
      message: err.message ? "تعذر إنشاء الاستطلاع." : "تعذر إنشاء الاستطلاع.",
    };
  }
}
