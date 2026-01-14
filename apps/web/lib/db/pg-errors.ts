export type FieldErrors = Partial<
  Record<
    "title" | "description" | "vote_type" | "points_total" | "options",
    string
  >
>;

export type ActionFail = {
  ok: false;
  formError: string;
  fieldErrors?: FieldErrors;
  debugId?: string;
};

export function getPgCode(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null) return (e as any).code;
  return undefined;
}

export function getPgMessage(e: unknown): string | undefined {
  if (typeof e === "object" && e !== null) return (e as any).message;
  return undefined;
}

export function mapPgErrorToArabic(e: unknown): ActionFail {
  const code = getPgCode(e);

  // أشهر الأكواد
  if (code === "23505") {
    return { ok: false, formError: "بيانات مكررة. راجع القيم وحاول مرة أخرى." };
  }
  if (code === "23502") {
    return { ok: false, formError: "يوجد حقل مطلوب فارغ. راجع النموذج." };
  }
  if (code === "23514") {
    // check constraint (مثال: points_total لازم >0 عند points_allocation)
    return {
      ok: false,
      formError:
        "القيم المدخلة غير متوافقة مع قواعد النظام. راجع نوع التصويت والنقاط.",
    };
  }
  if (code === "23503") {
    return {
      ok: false,
      formError: "مرجع غير صالح (بيانات مرتبطة غير موجودة).",
    };
  }
  if (code === "22P02") {
    return { ok: false, formError: "صيغة رقم/قيمة غير صحيحة." };
  }
  if (code === "40001") {
    return { ok: false, formError: "حدث تعارض أثناء الحفظ. حاول مرة أخرى." };
  }

  return { ok: false, formError: "حدث خطأ غير متوقع أثناء الحفظ." };
}
