"use client";

import { DataTable } from "@/components/dashboard-ui/data-table";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent } from "@/components/shadcn/card";
import { format } from "date-fns";
import { arEG } from "date-fns/locale";
import { Button } from "@/components/shadcn/button";
import { Eye, CheckCircle2, Trophy } from "lucide-react";
import Link from "next/link";
import { PollListResult } from "@/lib/db/polls";

interface PollsTableProps {
  data: PollListResult[];
}

export function PollsTable({ data }: PollsTableProps) {
  const columns = [
    {
      header: "العنوان",
      accessorKey: "title" as const,
    },
    {
      header: "الحالة",
      cell: (item: PollListResult) => (
        <Badge variant={item.is_active ? "default" : "secondary"}>
          {item.is_active ? "نشط" : "مغلق"}
        </Badge>
      ),
    },
    {
      header: "النوع",
      cell: (item: PollListResult) =>
        item.vote_type === "single_choice" ? "اختيار واحد" : "توزيع نقاط",
    },
    {
      header: "عدد الأصوات",
      accessorKey: "vote_count" as const,
    },
    {
      header: "التاريخ",
      cell: (item: PollListResult) =>
        format(new Date(item.created_at), "dd MMM yyyy", { locale: arEG }),
    },
    {
      header: "إجراءات",
      cell: (item: PollListResult) => (
        <Link href={`/dashboard/polls/${item.id}`}>
          <Button variant="ghost" size="sm">
            <Eye className="h-4 w-4 ml-1" />
            عرض
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      data={data}
      columns={columns}
      searchKey="title"
      searchPlaceholder="بحث في الاستطلاعات..."
      mobileCard={(item) => (
        <Card className="mb-4">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-lg leading-tight mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {item.creator_name}
                </p>
              </div>
              <Badge variant={item.is_active ? "default" : "secondary"}>
                {item.is_active ? "نشط" : "مغلق"}
              </Badge>
            </div>

            <div className="flex justify-between items-center text-sm text-muted-foreground pt-2 border-t">
              <div className="flex items-center gap-2">
                {item.vote_type === "single_choice" ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <Trophy className="w-4 h-4 text-amber-600" />
                )}
                <span>{item.vote_count} صوت</span>
              </div>

              <Link href={`/dashboard/polls/${item.id}`}>
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 ml-1" />
                  التفاصيل
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    />
  );
}
