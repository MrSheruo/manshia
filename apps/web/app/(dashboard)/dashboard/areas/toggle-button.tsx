"use client";

import { Button } from "@/components/shadcn/button";
import { toggleAreaStatusAction } from "@/actions/area-toggle";
import { toast } from "sonner";
import { Loader2, Power, PowerOff } from "lucide-react";
import { useState } from "react";

export function ToggleAreaButton({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    const res = await toggleAreaStatusAction(id, isActive);
    setLoading(false);

    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      disabled={loading}
      className={
        isActive
          ? "text-destructive hover:text-destructive"
          : "text-green-600 hover:text-green-600"
      }
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : isActive ? (
        <PowerOff className="h-4 w-4" />
      ) : (
        <Power className="h-4 w-4" />
      )}
      <span className="sr-only">Toggle</span>
    </Button>
  );
}
