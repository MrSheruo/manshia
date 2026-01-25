"use client";

import { useState } from "react";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { AlertTriangle } from "lucide-react";

const VOTING_API_URL =
  process.env.NEXT_PUBLIC_VOTING_API_URL || "http://localhost:3010";

export function ResetDatabaseClient() {
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canReset = confirmText.trim().toLowerCase() === "reset";

  async function onReset() {
    if (!canReset || loading) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(
        `${VOTING_API_URL}/api/admin/reset-database`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ reason: reason.trim() || "dashboard reset" }),
        },
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorMessage =
          data?.error?.message || "فشل في إعادة ضبط قاعدة البيانات";
        setError(errorMessage);
        return;
      }

      setMessage(
        "تمت إعادة ضبط قاعدة البيانات بنجاح. سيتم تسجيل خروجك تلقائيًا.",
      );
    } catch (err) {
      setError("فشل في إعادة ضبط قاعدة البيانات");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-destructive">
              تحذير: هذا الإجراء يحذف كل البيانات
            </p>
            <p className="text-sm text-muted-foreground">
              سيتم إعادة إنشاء الجداول وإضافة سجل تدقيق جديد لهذا الإجراء.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">سبب الإجراء (اختياري)</label>
        <Input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="مثال: تنظيف قاعدة البيانات للتجربة"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">اكتب RESET للتأكيد</label>
        <Input
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="RESET"
        />
      </div>

      <Button
        variant="destructive"
        onClick={onReset}
        disabled={!canReset || loading}
      >
        {loading ? "جارٍ إعادة الضبط..." : "إعادة ضبط قاعدة البيانات"}
      </Button>

      {message && <p className="text-sm text-green-600">{message}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
