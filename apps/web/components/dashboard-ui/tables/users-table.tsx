"use client";

import { DataTable } from "@/components/dashboard-ui/data-table";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent } from "@/components/shadcn/card";
import { format } from "date-fns";
import { arEG } from "date-fns/locale";
import {
  Shield,
  ShieldAlert,
  User as UserIcon,
  Settings,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/shadcn/button";
import { User } from "@/lib/db/users";

interface UsersTableProps {
  data: User[];
}

export function UsersTable({ data }: UsersTableProps) {
  const columns = [
    {
      header: "الاسم",
      accessorKey: "full_name_ar" as const,
    },
    {
      header: "رقم الهاتف",
      accessorKey: "phone" as const,
    },
    {
      header: "المنطقة",
      accessorKey: "area_name" as const,
      cell: (item: User) => item.area_name || "-",
    },
    {
      header: "الدور",
      cell: (item: User) => (
        <Badge
          variant={
            item.role === "super_admin"
              ? "default"
              : item.role === "admin"
              ? "destructive"
              : "outline"
          }
        >
          {item.role === "super_admin"
            ? "مدير أعلى"
            : item.role === "admin"
            ? "مسؤول"
            : "مستخدم"}
        </Badge>
      ),
    },
    {
      header: "تاريخ التسجيل",
      cell: (item: User) =>
        format(new Date(item.created_at), "dd MMMM yyyy", { locale: arEG }),
    },
    {
      header: "إجراءات",
      cell: (item: User) => (
        <Link href={`/dashboard/users/${item.id}`}>
          <Button variant="ghost" size="sm">
            <Settings className="w-4 h-4 ml-1" />
            إدارة
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      data={data}
      columns={columns}
      searchKey="full_name_ar"
      searchPlaceholder="بحث عن مستخدم..."
      mobileCard={(item) => (
        <Card className="mb-4">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-bold text-lg">{item.full_name_ar}</p>
                <p className="text-sm text-muted-foreground">{item.phone}</p>
              </div>
              <Badge
                variant={
                  item.role === "super_admin"
                    ? "default"
                    : item.role === "admin"
                    ? "destructive"
                    : "outline"
                }
              >
                {item.role === "super_admin" ? (
                  <ShieldAlert className="w-3 h-3 ml-1" />
                ) : item.role === "admin" ? (
                  <Shield className="w-3 h-3 ml-1" />
                ) : (
                  <UserIcon className="w-3 h-3 ml-1" />
                )}
                {item.role === "super_admin"
                  ? "مدير أعلى"
                  : item.role === "admin"
                  ? "مسؤول"
                  : "مستخدم"}
              </Badge>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground pt-2 border-t items-center">
              <span>{item.area_name || "غير محدد"}</span>
              <Link href={`/dashboard/users/${item.id}`}>
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 ml-1" />
                  التفاصيل
                </Button>
              </Link>
            </div>
            <div className="text-xs text-muted-foreground text-left" dir="ltr">
              {format(new Date(item.created_at), "dd MMM yyyy")}
            </div>
          </CardContent>
        </Card>
      )}
    />
  );
}
