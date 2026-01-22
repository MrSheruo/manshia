"use client";

import * as React from "react";
import { toast } from "sonner";
import { createPollAction, type CreatePollState } from "@/lib/db/create-polls";

import { cn } from "@/lib/utils";
import { Button } from "@/components/shadcn/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";
import { Input } from "@/components/shadcn/input";
import { Textarea } from "@/components/shadcn/textarea";
import { Label } from "@/components/shadcn/label";
import { RadioGroup, RadioGroupItem } from "@/components/shadcn/radio-group";
import { Card } from "@/components/shadcn/card";
import {
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  AlertCircle,
} from "lucide-react";

type Step = 1 | 2 | 3 | 4;
type VoteType = "single_choice" | "points_allocation";

interface WizardData {
  title: string;
  description: string;
  vote_type: VoteType;
  options: string[];
  points_total: number;
}

const INITIAL_DATA: WizardData = {
  title: "",
  description: "",
  vote_type: "single_choice",
  options: ["", ""],
  points_total: 10,
};

export function CreatePollDialogSimple() {
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<Step>(1);
  const [data, setData] = React.useState<WizardData>(INITIAL_DATA);
  const [errors, setErrors] = React.useState<string[]>([]);

  // Server Action State
  const [state, formAction, isPending] = React.useActionState<
    CreatePollState | null,
    FormData
  >(createPollAction, null);

  // Reset logic
  React.useEffect(() => {
    if (state?.ok) {
      toast.success(state.message);
      setOpen(false);
      resetWizard();
    } else if (state?.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  function resetWizard() {
    setStep(1);
    setData(INITIAL_DATA);
    setErrors([]);
  }

  // --- Step Navigation Logic ---

  function validateStep(currentStep: Step): boolean {
    const newErrors: string[] = [];

    if (currentStep === 1) {
      if (!data.title.trim()) newErrors.push("يرجى كتابة عنوان الاستطلاع.");
      if (data.title.length > 200) newErrors.push("العنوان طويل جدًا.");
    }

    if (currentStep === 2) {
      if (data.vote_type === "points_allocation") {
        if (!data.points_total || data.points_total <= 0) {
          newErrors.push("يجب تحديد نقاط أكبر من صفر.");
        }
      }
    }

    if (currentStep === 3) {
      const validOptions = data.options.filter((o) => o.trim().length > 0);
      if (validOptions.length < 2) {
        newErrors.push("يجب إضافة خيارين على الأقل.");
      }
      if (validOptions.some((o) => o.length > 200)) {
        newErrors.push("بعض الخيارات طويلة جدًا.");
      }
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  }

  function nextStep() {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, 4) as Step);
    }
  }

  function prevStep() {
    setErrors([]);
    setStep((s) => Math.max(s - 1, 1) as Step);
  }

  // --- Data Helpers ---

  function updateOption(idx: number, val: string) {
    const newOpts = [...data.options];
    newOpts[idx] = val;
    setData({ ...data, options: newOpts });
  }

  function addOption() {
    if (data.options.length >= 12) {
      toast.error("الحد الأقصى 12 خيارًا");
      return;
    }
    setData({ ...data, options: [...data.options, ""] });
  }

  function removeOption(idx: number) {
    if (data.options.length <= 2) {
      toast.error("يجب أن يكون هناك خياران على الأقل");
      return;
    }
    setData({
      ...data,
      options: data.options.filter((_, i) => i !== idx),
    });
  }

  // --- Render Steps ---

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setTimeout(resetWizard, 300); // reset after fade out
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-5 h-5" />
          إنشاء استطلاع
        </Button>
      </DialogTrigger>

      <DialogContent
        className="h-dvh w-full max-w-full sm:h-auto sm:max-w-2xl sm:rounded-xl p-0 gap-0 overflow-hidden flex flex-col bg-background"
        dir="rtl"
      >
        {/* Header - Fixed */}
        <DialogHeader className="p-4 border-b flex-shrink-0 bg-muted/20">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-primary">
              {step === 4 ? "مراجعة الاستطلاع" : `خطوة ${step} من 4`}
            </DialogTitle>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={cn(
                    "h-2 w-8 rounded-full transition-colors",
                    step >= i ? "bg-primary" : "bg-muted"
                  )}
                />
              ))}
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-md mx-auto space-y-6">
            {/* Validation Errors */}
            {errors.length > 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-destructive text-sm flex gap-2 items-start">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div className="grid gap-1">
                  {errors.map((e, i) => (
                    <p key={i}>{e}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Step 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
                <div className="grid gap-3">
                  <Label htmlFor="title" className="text-lg font-medium">
                    عنوان الاستطلاع <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="title"
                    autoFocus
                    placeholder="مثال: ما رأيك في الحديقة الجديدة؟"
                    className="h-14 text-lg bg-muted/30"
                    value={data.title}
                    onChange={(e) =>
                      setData({ ...data, title: e.target.value })
                    }
                  />
                  <p className="text-sm text-muted-foreground">
                    اكتب سؤالًا واضحًا ومختصرًا.
                  </p>
                </div>

                <div className="grid gap-3">
                  <Label htmlFor="desc" className="text-lg font-medium">
                    وصف إضافي (اختياري)
                  </Label>
                  <Textarea
                    id="desc"
                    placeholder="تفاصيل تساعد المصوتين على الفهم..."
                    className="min-h-30 text-base bg-muted/30 resize-none"
                    value={data.description}
                    onChange={(e) =>
                      setData({ ...data, description: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            {/* Step 2: Vote Configuration */}
            {step === 2 && (
              <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
                <Label className="text-lg font-medium">كيف سيتم التصويت؟</Label>

                <RadioGroup
                  value={data.vote_type}
                  onValueChange={(v) =>
                    setData({ ...data, vote_type: v as VoteType })
                  }
                  className="grid gap-4"
                >
                  <Label
                    className={cn(
                      "cursor-pointer border-2 rounded-xl p-5 transition-all hover:bg-muted/50",
                      data.vote_type === "single_choice"
                        ? "border-primary bg-primary/5"
                        : "border-muted"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <RadioGroupItem
                        value="single_choice"
                        className="h-5 w-5"
                      />
                      <div className="space-y-1">
                        <span className="text-lg font-bold block">
                          اختيار واحد
                        </span>
                        <span className="text-muted-foreground font-normal">
                          المصوت يختار إجابة واحدة فقط. (الأكثر شيوعًا)
                        </span>
                      </div>
                    </div>
                  </Label>

                  <Label
                    className={cn(
                      "cursor-pointer border-2 rounded-xl p-5 transition-all hover:bg-muted/50",
                      data.vote_type === "points_allocation"
                        ? "border-primary bg-primary/5"
                        : "border-muted"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <RadioGroupItem
                        value="points_allocation"
                        className="h-5 w-5"
                      />
                      <div className="space-y-1">
                        <span className="text-lg font-bold block">
                          توزيع النقاط
                        </span>
                        <span className="text-muted-foreground font-normal">
                          المصوت يوزع عددًا من النقاط على الخيارات.
                        </span>
                      </div>
                    </div>
                  </Label>
                </RadioGroup>

                {data.vote_type === "points_allocation" && (
                  <div className="mt-4 p-4 bg-muted/40 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
                    <Label htmlFor="points" className="text-base font-medium">
                      عدد النقاط المتاحة لكل مستخدم
                    </Label>
                    <Input
                      id="points"
                      type="number"
                      inputMode="numeric"
                      value={data.points_total}
                      onChange={(e) =>
                        setData({
                          ...data,
                          points_total: parseInt(e.target.value) || 0,
                        })
                      }
                      className="h-12 text-lg"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Options */}
            {step === 3 && (
              <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium">خيارات الإجابة</Label>
                  <span className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded-md">
                    {data.options.length} خيارات
                  </span>
                </div>

                <div className="grid gap-4">
                  {data.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className="flex gap-2 animate-in fade-in slide-in-from-left-2 duration-300"
                    >
                      <span className="flex-none flex items-center justify-center w-8 h-12 text-muted-foreground font-medium">
                        {idx + 1}
                      </span>
                      <Input
                        value={opt}
                        onChange={(e) => updateOption(idx, e.target.value)}
                        placeholder={`الخيار رقم ${idx + 1}`}
                        className="h-12 text-lg bg-muted/30"
                        autoFocus={idx === data.options.length - 1} // Auto-focus new inputs
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOption(idx)}
                        disabled={data.options.length <= 2}
                        className="h-12 w-12 text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={addOption}
                  variant="outline"
                  className="w-full h-14 border-dashed border-2 gap-2 text-lg text-muted-foreground hover:text-primary hover:border-primary"
                >
                  <Plus className="w-5 h-5" />
                  إضافة خيار جديد
                </Button>
              </div>
            )}

            {/* Step 4: Review - Wrapped in Form */}
            {step === 4 && (
              <form
                action={formAction}
                className="space-y-6 animate-in zoom-in-95 fade-in duration-300"
              >
                {/* Hidden Inputs for Server Action */}
                <input type="hidden" name="title" value={data.title} />
                <input
                  type="hidden"
                  name="description"
                  value={data.description}
                />
                <input type="hidden" name="vote_type" value={data.vote_type} />
                <input
                  type="hidden"
                  name="points_total"
                  value={data.points_total}
                />
                {data.options
                  .filter((o) => o.trim())
                  .map((o, i) => (
                    <input key={i} type="hidden" name="options" value={o} />
                  ))}

                <Card className="p-4 space-y-4 bg-muted/20 border-dashed">
                  <div>
                    <h3 className="text-sm text-muted-foreground font-medium mb-1">
                      العنوان
                    </h3>
                    <p className="text-lg font-bold">{data.title}</p>
                  </div>

                  {data.description && (
                    <div>
                      <h3 className="text-sm text-muted-foreground font-medium mb-1">
                        الوصف
                      </h3>
                      <p className="text-base">{data.description}</p>
                    </div>
                  )}

                  <div className="flex gap-8">
                    <div>
                      <h3 className="text-sm text-muted-foreground font-medium mb-1">
                        النوع
                      </h3>
                      <p className="text-base font-medium">
                        {data.vote_type === "single_choice"
                          ? "اختيار واحد"
                          : "توزيع نقاط"}
                      </p>
                    </div>
                    {data.vote_type === "points_allocation" && (
                      <div>
                        <h3 className="text-sm text-muted-foreground font-medium mb-1">
                          النقاط
                        </h3>
                        <p className="text-base font-medium">
                          {data.points_total}
                        </p>
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm text-muted-foreground font-medium mb-1">
                        عدد الخيارات
                      </h3>
                      <p className="text-base font-medium">
                        {data.options.filter((o) => o.trim()).length}
                      </p>
                    </div>
                  </div>
                </Card>

                <div className="bg-primary/5 p-4 rounded-lg flex gap-3 items-center text-primary">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <p className="text-sm font-medium">
                    أنت على وشك نشر الاستطلاع. هل البيانات صحيحة؟
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 h-14 text-lg shadow-lg"
                  >
                    {isPending ? "جارٍ الحفظ..." : "نشر الاستطلاع الآن"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer Navigation - Fixed */}
        {step < 4 && (
          <div className="p-4 border-t bg-muted/20 flex gap-3 shrink-0">
            {step > 1 && (
              <Button
                variant="outline"
                onClick={prevStep}
                className="h-12 w-12 p-0 shrink-0"
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            )}

            <Button
              onClick={nextStep}
              className="flex-1 h-12 text-lg font-medium"
            >
              المتابعة:{" "}
              {step === 1
                ? "نوع التصويت"
                : step === 2
                ? "الخيارات"
                : "المراجعة"}
              <ChevronLeft className="w-5 h-5 mr-auto pl-1" />
            </Button>
            <Button
              onClick={() => setOpen(false)}
              data-slot="dialog-close"
              variant="destructive"
              className="flex-1 h-12 text-lg font-medium"
            >
              إلغاء
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
