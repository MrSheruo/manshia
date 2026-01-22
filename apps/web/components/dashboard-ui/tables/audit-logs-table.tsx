"use client";

import { DataTable } from "@/components/dashboard-ui/data-table";
import { Card, CardContent } from "@/components/shadcn/card";
import { format } from "date-fns";
import { arEG } from "date-fns/locale";
import { Activity } from "lucide-react";
import { AuditLog } from "@/lib/db/audit";

const ACTION_MAP: Record<string, string> = {
  "poll.create": "إنشاء استطلاع جديد",
  "poll.update": "تعديل استطلاع",
  "poll.delete": "حذف استطلاع",
  "user.create": "إضافة مستخدم جديد",
  "user.update": "تعديل بيانات مستخدم",
  "user.delete": "حذف مستخدم",
  "address_area.create": "إضافة منطقة سكنية",
  "address_area.update": "تعديل منطقة سكنية",
  "address_area.delete": "حذف منطقة سكنية",
  "auth.login": "تسجيل دخول",
  "auth.logout": "تسجيل خروج",
};

function formatAction(action: string) {
  return ACTION_MAP[action] || action;
}

interface AuditLogsTableProps {
  data: AuditLog[];
}

export function AuditLogsTable({ data }: AuditLogsTableProps) {
  const columns = [
    {
      header: "الإجراء",
      accessorKey: "action" as const,
      cell: (item: AuditLog) => formatAction(item.action),
    },
    {
      header: "القائم بالعملية",
      accessorKey: "actor_name" as const,
      cell: (item: AuditLog) => item.actor_name || "نظام",
    },
    {
      header: "الهدف",
      accessorKey: "entity" as const,
    },
    {
      header: "التوقيت",
      cell: (item: AuditLog) =>
        format(new Date(item.created_at), "dd MMM yyyy - hh:mm a", {
          locale: arEG,
        }),
    },
  ];

  return (
    <DataTable
      data={data}
      columns={columns}
      searchKey="action"
      searchPlaceholder="بحث في السجل..."
      mobileCard={(item) => (
        <Card className="mb-4">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-primary" />
              <span className="font-bold">{formatAction(item.action)}</span>
            </div>
            <div className="text-sm grid grid-cols-2 gap-y-1">
              <span className="text-muted-foreground">بواسطة:</span>
              <span>{item.actor_name || "نظام"}</span>

              <span className="text-muted-foreground">الهدف:</span>
              <span>
                {item.entity} #{item.entity_id}
              </span>

              <span className="text-muted-foreground">التوقيت:</span>
              <span dir="ltr" className="text-right">
                {format(new Date(item.created_at), "yyyy-MM-dd hh:mm a")}
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    />
  );
}
