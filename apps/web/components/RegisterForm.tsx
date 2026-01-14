"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcn/select";
import { AlertCircle, Check } from "lucide-react";

// Schemas (kept same)
const step1Schema = z.object({
  full_name_ar: z
    .string()
    .min(4, "الاسم يجب أن يكون 4 أحرف على الأقل")
    .max(120, "الاسم طويل جداً"),
  national_id: z
    .string()
    .length(14, "الرقم القومي يجب أن يكون 14 رقم")
    .regex(/^[23]\d{13}$/, "الرقم القومي غير صالح"),
});

const step2Schema = z
  .object({
    password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "كلمات المرور غير متطابقة",
    path: ["confirm_password"],
  });

const step3Schema = z.object({
  email: z
    .string()
    .email("البريد الإلكتروني غير صالح")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, "رقم الهاتف غير صالح")
    .optional()
    .or(z.literal("")),
  address_area_id: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;
type Step3Data = z.infer<typeof step3Schema>;

interface AddressArea {
  id: string;
  name_ar: string;
}

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<
    Partial<Step1Data & Step2Data & Step3Data>
  >({});
  const [addressAreas, setAddressAreas] = useState<AddressArea[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/address-areas")
      .then((res) => res.json())
      .then((data) => setAddressAreas(data.areas || []))
      .catch(console.error);
  }, []);

  const step1Form = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      full_name_ar: formData.full_name_ar || "",
      national_id: formData.national_id || "",
    },
  });

  const step2Form = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      password: formData.password || "",
      confirm_password: formData.confirm_password || "",
    },
  });

  const step3Form = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      email: formData.email || "",
      phone: formData.phone || "",
      address_area_id: formData.address_area_id || "",
    },
  });

  const handleStep1Submit = (data: Step1Data) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(2);
  };

  const handleStep2Submit = (data: Step2Data) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setStep(3);
  };

  const handleStep3Submit = async (data: Step3Data) => {
    setIsLoading(true);
    setError(null);
    const finalData = {
      ...formData,
      ...data,
      email: data.email || null,
      phone: data.phone || null,
      address_area_id: data.address_area_id || null,
    };

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalData),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "حدث خطأ أثناء التسجيل");
        setIsLoading(false);
        return;
      }
      router.push("/vote"); // Redirect to vote as per requirements
      router.refresh();
    } catch (e) {
      setError("حدث خطأ في الاتصال");
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              s === step
                ? "bg-primary text-primary-foreground scale-110 shadow-lg shadow-primary/25"
                : s < step
                ? "bg-primary/20 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {s < step ? <Check className="w-4 h-4" /> : s}
          </div>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {step === 1 && (
        <form
          onSubmit={step1Form.handleSubmit(handleStep1Submit)}
          className="space-y-4 animate-in slide-in-from-right-4 duration-300"
        >
          <div className="space-y-2">
            <Label htmlFor="full_name_ar">الاسم الكامل</Label>
            <Input
              id="full_name_ar"
              placeholder="أدخل اسمك الكامل بالعربية"
              {...step1Form.register("full_name_ar")}
            />
            {step1Form.formState.errors.full_name_ar && (
              <p className="text-destructive text-sm">
                {step1Form.formState.errors.full_name_ar.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="national_id">الرقم القومي</Label>
            <Input
              id="national_id"
              placeholder="14 رقم"
              maxLength={14}
              {...step1Form.register("national_id")}
              className="text-left"
              dir="ltr"
            />
            {step1Form.formState.errors.national_id && (
              <p className="text-destructive text-sm">
                {step1Form.formState.errors.national_id.message}
              </p>
            )}
          </div>
          <Button type="submit" className="w-full">
            التالي
          </Button>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={step2Form.handleSubmit(handleStep2Submit)}
          className="space-y-4 animate-in slide-in-from-right-4 duration-300"
        >
          <div className="space-y-2">
            <Label htmlFor="password">كلمة المرور</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...step2Form.register("password")}
              dir="ltr"
            />
            {step2Form.formState.errors.password && (
              <p className="text-destructive text-sm">
                {step2Form.formState.errors.password.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm_password">تأكيد كلمة المرور</Label>
            <Input
              id="confirm_password"
              type="password"
              placeholder="••••••••"
              {...step2Form.register("confirm_password")}
              dir="ltr"
            />
            {step2Form.formState.errors.confirm_password && (
              <p className="text-destructive text-sm">
                {step2Form.formState.errors.confirm_password.message}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(1)}
              className="flex-1"
            >
              السابق
            </Button>
            <Button type="submit" className="flex-1">
              التالي
            </Button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form
          onSubmit={step3Form.handleSubmit(handleStep3Submit)}
          className="space-y-4 animate-in slide-in-from-right-4 duration-300"
        >
          <div className="bg-muted/50 p-4 rounded-lg text-sm text-muted-foreground text-center">
            يمكنك تخطي هذه الخطوة وتحديث بياناتك لاحقاً
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input
              id="email"
              type="email"
              placeholder="example@mail.com"
              {...step3Form.register("email")}
              className="text-left"
              dir="ltr"
            />
            {step3Form.formState.errors.email && (
              <p className="text-destructive text-sm">
                {step3Form.formState.errors.email.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">رقم الهاتف</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+20..."
              {...step3Form.register("phone")}
              className="text-left"
              dir="ltr"
            />
            {step3Form.formState.errors.phone && (
              <p className="text-destructive text-sm">
                {step3Form.formState.errors.phone.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="address_area_id">المنطقة</Label>
            <Select
              onValueChange={(val) =>
                step3Form.setValue("address_area_id", val)
              }
              defaultValue={step3Form.getValues("address_area_id")}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر المنطقة" />
              </SelectTrigger>
              <SelectContent>
                {addressAreas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.name_ar}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(2)}
              className="flex-1"
            >
              السابق
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                handleStep3Submit({ email: "", phone: "", address_area_id: "" })
              }
              disabled={isLoading}
              className="flex-1"
            >
              تخطي
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? "جارٍ الحفظ..." : "إتمام"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
