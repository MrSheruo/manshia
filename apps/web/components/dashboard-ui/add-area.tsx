"use client";

import * as React from "react";
import { createAddressAreaAction } from "@/actions/address-areas-action";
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
import { Label } from "@/components/shadcn/label";
import { toast } from "sonner";
import { Plus } from "lucide-react";

type ActionState =
  | { ok: true; message: string; id: string }
  | { ok: false; message: string }
  | null;

export function CreateAddressAreaDialog() {
  const [open, setOpen] = React.useState(false);

  const [state, formAction, isPending] = React.useActionState<
    ActionState,
    FormData
  >(createAddressAreaAction, null);

  React.useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      setOpen(false);
    } else {
      toast.error(state.message);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-5 h-5" />
          إضافة منطقة
        </Button>
      </DialogTrigger>

      <DialogContent dir="rtl" className="sm:max-w-130 text-right">
        <DialogHeader>
          <DialogTitle>إضافة منطقة سكنية</DialogTitle>
          <DialogDescription>
            أدخل اسم المنطقة باللغة العربية.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name_ar">اسم المنطقة (عربي)</Label>
            <Input
              id="name_ar"
              name="name_ar"
              placeholder="مثال: المنشية"
              autoComplete="off"
              required
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "جارٍ الحفظ..." : "حفظ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
