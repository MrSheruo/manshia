"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useActionState, useEffect, useTransition } from "react";
import { updateProfileAction, ProfileState } from "@/actions/profile-action";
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

// Same schema as server action for client validation
const profileSchema = z.object({
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, "رقم الهاتف غير صالح")
    .optional()
    .or(z.literal("")),
  address_area_id: z
    .string()
    .uuid("اختر منطقة صحيحة")
    .optional()
    .or(z.literal("")),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  user: {
    phone: string | null;
    address_area_id: string | null;
  };
  areas: { id: string; name_ar: string }[];
}

export function ProfileForm({ user, areas }: ProfileFormProps) {
  const [state, action, isPending] = useActionState(
    updateProfileAction,
    {} as ProfileState,
  );
  const [, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      phone: user.phone || "",
      address_area_id: user.address_area_id || "",
    },
  });

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message);
    } else if (state.message) {
      toast.error(state.message);
    }
  }, [state]);

  const onSubmit = (data: ProfileFormValues) => {
    // This is a workaround because useActionState's action can be called directly
    // but mixing it with react-hook-form's handleSubmit requires constructing FormData
    const formData = new FormData();
    formData.append("phone", data.phone || "");
    formData.append("address_area_id", data.address_area_id || "");

    // Trigger the server action
    startTransition(() => {
      action(formData);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>تعديل البيانات</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="phone">رقم الهاتف</Label>
            <Input
              id="phone"
              placeholder="01xxxxxxxxx"
              {...register("phone")}
              dir="ltr"
              className="text-right"
            />
            <p className="text-sm text-muted-foreground">رقم الهاتف للتواصل.</p>
            {errors.phone && (
              <p className="text-destructive text-sm">{errors.phone.message}</p>
            )}
            {state.fieldErrors?.phone && (
              <p className="text-destructive text-sm">
                {state.fieldErrors.phone}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address_area_id">المنطقة السكنية</Label>
            <Select
              onValueChange={(val) => setValue("address_area_id", val)}
              defaultValue={user.address_area_id || ""}
            >
              <SelectTrigger id="address_area_id">
                <SelectValue placeholder="اختر المنطقة" />
              </SelectTrigger>
              <SelectContent>
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.name_ar}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              المنطقة التي تسكن فيها حالياً.
            </p>
            {errors.address_area_id && (
              <p className="text-destructive text-sm">
                {errors.address_area_id.message}
              </p>
            )}
            {state.fieldErrors?.address_area_id && (
              <p className="text-destructive text-sm">
                {state.fieldErrors.address_area_id}
              </p>
            )}
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            حفظ التغييرات
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
