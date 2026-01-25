"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { withTx } from "@/lib/db/tx";
import {
  mapPgErrorToArabic,
  type ActionFail,
  type FieldErrors,
} from "@/lib/db/pg-errors";
import {
  insertPoll,
  insertPollOptions,
  insertAudit,
  type VoteType,
} from "@/lib/db/polls";

export type CreatePollState =
  | { ok: true; message: string; pollId: string }
  | ActionFail;

function normalizeOptions(raw: string[]) {
  // trim + remove empties
  const cleaned = raw.map((s) => s.trim()).filter(Boolean);

  // remove duplicates (case/space-insensitive)
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const o of cleaned) {
    const key = o.replace(/\s+/g, " ").toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(o);
    }
  }
  return unique;
}

export async function createPollAction(
  _prev: CreatePollState | null,
  formData: FormData
): Promise<CreatePollState> {
  const session = await getSession();
  if (!session) return { ok: false, formError: "يجب تسجيل الدخول أولاً." };
  if (!isAdminRole(session.role))
    return { ok: false, formError: "غير مصرح لك بهذه العملية." };

  const debugId = randomUUID();

  // قراءة الحقول
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const vote_type = String(
    formData.get("vote_type") ?? "single_choice"
  ) as VoteType;

  const rawOptions = formData.getAll("options").map((x) => String(x ?? ""));
  const options = normalizeOptions(rawOptions);

  const fieldErrors: FieldErrors = {};

  // Validations متوافقة مع DDL
  if (title.length < 3 || title.length > 200) {
    fieldErrors.title = "العنوان يجب أن يكون بين 3 و 200 حرف.";
  }

  // options: min 2، ويفضل سقف بسيط لتجنب الفوضى
  if (options.length < 2) {
    fieldErrors.options = "أضف خيارين على الأقل.";
  }
  if (options.length > 12) {
    fieldErrors.options = "عدد الخيارات كبير. الحد الأقصى 12 خيار.";
  }
  // كل خيار <= 200 حسب الجدول
  if (options.some((o) => o.length < 1 || o.length > 200)) {
    fieldErrors.options = "كل خيار يجب أن يكون بين 1 و 200 حرف.";
  }

  if (vote_type !== "single_choice" && vote_type !== "points_allocation") {
    fieldErrors.vote_type = "اختر نوع تصويت صحيح.";
  }

  let points_total: number | null = null;
  if (vote_type === "points_allocation") {
    const raw = String(formData.get("points_total") ?? "").trim();
    const n = Number(raw);

    if (!Number.isFinite(n) || n <= 0) {
      fieldErrors.points_total = "إجمالي النقاط يجب أن يكون رقمًا أكبر من صفر.";
    } else if (!Number.isInteger(n)) {
      fieldErrors.points_total = "إجمالي النقاط يجب أن يكون رقمًا صحيحًا.";
    } else if (n > 32767) {
      // SMALLINT
      fieldErrors.points_total = "إجمالي النقاط كبير جدًا (أقصى قيمة 32767).";
    } else {
      points_total = n;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      formError: "راجع الحقول المظللة بالأحمر.",
      fieldErrors,
      debugId,
    };
  }

  try {
    const pollId = await withTx(async (tx) => {
      const id = await insertPoll(tx, {
        title,
        description,
        vote_type,
        points_total,
        created_by: session.id,
      });

      if (!id) throw new Error("POLL_INSERT_FAILED");

      await insertPollOptions(tx, id, options);

      await insertAudit(tx, {
        actor_id: session.id,
        action: "poll.create",
        entity: "polls",
        entity_id: id,
        meta: { title, vote_type, optionsCount: options.length },
      });

      return id;
    });

    revalidatePath("/admin/polls");
    return { ok: true, message: "تم إنشاء الاستطلاع بنجاح ✅", pollId };
  } catch (e) {
    const mapped = mapPgErrorToArabic(e);
    // رسائل أوضح لبعض الحالات
    const code = (e as any)?.code as string | undefined;

    // check_violation غالبًا بسبب (vote_type/points_total)
    if (code === "23514") {
      return {
        ...mapped,
        fieldErrors: {
          vote_type: "تأكد من نوع التصويت والنقاط.",
          points_total: "راجع قيمة النقاط.",
        },
        debugId,
      };
    }

    // أضف debugId عشان تعرف تتبع المشكلة
    return { ...mapped, debugId };
  }
}
