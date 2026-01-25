"use client";

import { Button } from "@/components/shadcn/button";
import { updateUserRoleAction } from "@/actions/user-role";
import { toast } from "sonner";
import { useState } from "react";
import { Loader2, ShieldAlert, UserCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";

interface UpdateRoleButtonProps {
  userId: string;
  currentRole: "admin" | "user" | "super_admin";
}

export function UpdateRoleButton({
  userId,
  currentRole,
}: UpdateRoleButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const isSuperAdmin = currentRole === "super_admin";
  const targetRole = currentRole === "admin" ? "user" : "admin";
  const label = isSuperAdmin
    ? "مدير أعلى"
    : currentRole === "admin"
    ? "خلع من المسؤولية"
    : "ترقية لمسؤول";

  async function onConfirm() {
    if (isSuperAdmin) return;
    setLoading(true);
    const res = await updateUserRoleAction(userId, targetRole);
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
        <Button
          variant={
            isSuperAdmin
              ? "secondary"
              : currentRole === "admin"
              ? "destructive"
              : "default"
          }
          disabled={isSuperAdmin}
        >
          {currentRole === "admin" ? (
            <ShieldAlert className="w-4 h-4 ml-2" />
          ) : (
            <UserCheck className="w-4 h-4 ml-2" />
          )}
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تأكيد تغيير الصلاحيات</DialogTitle>
          <DialogDescription>
            هل أنت متأكد من تغيير صلاحيات المستخدم إلى{" "}
            <strong>{targetRole === "admin" ? "مسؤول" : "مستخدم"}</strong>؟
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setOpen(false)}>
            إلغاء
          </Button>
          <Button
            variant={targetRole === "admin" ? "default" : "destructive"}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Loader2 className="w-4 h-4 ml-2 animate-spin" />}
            تأكيد التغيير
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

