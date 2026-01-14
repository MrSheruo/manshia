"use client";

import * as React from "react";
import { toast } from "sonner";
import { createPollAction, type CreatePollState } from "@/lib/db/create-polls";

import { Button } from "@/components/shadcn/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";
import { Input } from "@/components/shadcn/input";
import { Textarea } from "@/components/shadcn/textarea";
import { Label } from "@/components/shadcn/label";
import { RadioGroup, RadioGroupItem } from "@/components/shadcn/radio-group";

export function CreatePollDialogSimple() {
  const [open, setOpen] = React.useState(false);
  const [voteType, setVoteType] = React.useState<
    "single_choice" | "points_allocation"
  >("single_choice");
  const [options, setOptions] = React.useState<string[]>(["", ""]);

  const [state, formAction, isPending] = React.useActionState<
    CreatePollState | null,
    FormData
  >(createPollAction, null);

  React.useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      setOpen(false);
      setVoteType("single_choice");
      setOptions(["", ""]);
    } else {
      toast.error(state.formError);
    }
  }, [state]);

  function updateOption(i: number, v: string) {
    setOptions((prev) => prev.map((x, idx) => (idx === i ? v : x)));
  }
  function addOption() {
    setOptions((prev) => (prev.length >= 12 ? prev : [...prev, ""]));
  }
  function removeOption(i: number) {
    setOptions((prev) =>
      prev.length <= 2 ? prev : prev.filter((_, idx) => idx !== i)
    );
  }

  const fe = !state || state.ok ? {} : state.fieldErrors ?? {};
  const debugId = !state || state.ok ? undefined : state.debugId;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button dir="rtl" className="h-11 text-base">
          إنشاء استطلاع
        </Button>
      </DialogTrigger>

      <DialogContent dir="rtl" className="sm:max-w-[760px] text-right">
        <DialogHeader>
          <DialogTitle className="text-xl">إنشاء استطلاع جديد</DialogTitle>
          <DialogDescription className="text-base">
            اكتب العنوان، اختر نوع التصويت، ثم أضف الخيارات.
          </DialogDescription>
        </DialogHeader>

        {!state?.ok && (
          <div className="rounded-lg border p-3 text-right">
            <p className="text-sm font-medium">لم يتم الحفظ</p>
            <p className="text-sm opacity-80 mt-1">{state?.formError}</p>
            {state?.debugId ? (
              <p className="text-xs opacity-70 mt-2">
                رقم التتبع: <span className="font-mono">{state.debugId}</span>
              </p>
            ) : null}
          </div>
        )}

        <form action={formAction} className="grid gap-6">
          {/* العنوان */}
          <div className="grid gap-2">
            <Label htmlFor="title" className="text-base">
              عنوان الاستطلاع
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="مثال: أفضل مشروع للحي؟"
              className={`h-12 text-lg ${fe.title ? "border-destructive" : ""}`}
              required
            />
            {fe.title ? (
              <p className="text-sm text-destructive">{fe.title}</p>
            ) : null}
          </div>

          {/* الوصف */}
          <div className="grid gap-2">
            <Label htmlFor="description" className="text-base">
              الوصف (اختياري)
            </Label>
            <Textarea
              id="description"
              name="description"
              placeholder="اكتب وصفًا مختصرًا..."
              className="min-h-[110px] text-base"
            />
          </div>

          {/* نوع التصويت: RadioGroup */}
          <div className="grid gap-3">
            <Label className="text-base">نوع التصويت</Label>

            <input type="hidden" name="vote_type" value={voteType} />

            <RadioGroup
              value={voteType}
              onValueChange={(v) => setVoteType(v as any)}
              className="grid gap-3"
            >
              {/* اختيار واحد */}
              <Label
                className={`flex items-center gap-3 rounded-lg border p-4 cursor-pointer
                ${voteType === "single_choice" ? "ring-2 ring-ring" : ""}`}
              >
                <RadioGroupItem value="single_choice" />
                <div className="grid">
                  <span className="text-base font-medium">اختيار واحد</span>
                  <span className="text-sm opacity-80">
                    المستخدم يختار خيارًا واحدًا فقط.
                  </span>
                </div>
              </Label>

              {/* توزيع نقاط */}
              <Label
                className={`flex items-center gap-3 rounded-lg border p-4 cursor-pointer
                ${voteType === "points_allocation" ? "ring-2 ring-ring" : ""}`}
              >
                <RadioGroupItem value="points_allocation" />
                <div className="grid">
                  <span className="text-base font-medium">توزيع نقاط</span>
                  <span className="text-sm opacity-80">
                    المستخدم يوزّع نقاطًا على الخيارات.
                  </span>
                </div>
              </Label>
            </RadioGroup>

            {fe.vote_type ? (
              <p className="text-sm text-destructive">{fe.vote_type}</p>
            ) : null}
          </div>

          {/* النقاط */}
          {voteType === "points_allocation" && (
            <div className="grid gap-2">
              <Label htmlFor="points_total" className="text-base">
                إجمالي النقاط
              </Label>
              <Input
                id="points_total"
                name="points_total"
                inputMode="numeric"
                placeholder="مثال: 10"
                className={`h-12 text-lg ${
                  fe.points_total ? "border-destructive" : ""
                }`}
                required
              />
              <p className="text-sm opacity-80">
                مثال: 10 نقاط لتوزيعها على الخيارات.
              </p>
              {fe.points_total ? (
                <p className="text-sm text-destructive">{fe.points_total}</p>
              ) : null}
            </div>
          )}

          {/* الخيارات */}
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-base">الخيارات</Label>
              <Button
                type="button"
                variant="outline"
                onClick={addOption}
                className="h-11 text-base"
              >
                إضافة خيار
              </Button>
            </div>

            {fe.options ? (
              <p className="text-sm text-destructive">{fe.options}</p>
            ) : null}

            <div className="grid gap-3">
              {options.map((val, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <Input
                    name="options"
                    value={val}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`الخيار رقم ${idx + 1}`}
                    className="h-12 text-lg"
                    required={idx < 2}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeOption(idx)}
                    disabled={options.length <= 2}
                    className="h-11 text-base"
                  >
                    حذف
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="h-11 text-base"
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="h-11 text-base"
            >
              {isPending ? "جارٍ الإنشاء..." : "إنشاء"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
