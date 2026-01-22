"use client";

import { Button } from "@/components/shadcn/button";
import { closePollAction } from "@/actions/close-poll";
import { toast } from "sonner";
import { useState } from "react";
import { Ban, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";

export function ClosePollButton({ pollId }: { pollId: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onConfirm() {
    setLoading(true);
    const res = await closePollAction(pollId);
    setLoading(false);

    if (res.ok) {
      toast.success(res.message);
      setOpen(false);
    } else {
      toast.error(res.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Ban className="w-4 h-4 ml-2" />
          إغلاق الاستطلاع
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تأكيد إغلاق الاستطلاع</DialogTitle>
          <DialogDescription>
            هل أنت متأكد من إغلاق هذا الاستطلاع؟ لن يتمكن المستخدمون من التصويت
            بعد الآن.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setOpen(false)}>
            إلغاء
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
