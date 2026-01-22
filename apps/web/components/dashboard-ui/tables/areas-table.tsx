"use client";

import { DataTable } from "@/components/dashboard-ui/data-table";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent } from "@/components/shadcn/card";
import { ToggleAreaButton } from "@/app/(dashboard)/dashboard/areas/toggle-button";
import { AddressArea } from "@/lib/db/address";

interface AreasTableProps {
  data: AddressArea[];
}

export function AreasTable({ data }: AreasTableProps) {
  const columns = [
    {
      header: "الاسم",
      accessorKey: "name_ar" as const,
    },
    {
      header: "الحالة",
      cell: (item: AddressArea) => (
        <Badge variant={item.is_active ? "default" : "secondary"}>
          {item.is_active ? "نشط" : "غير نشط"}
        </Badge>
      ),
    },
    {
      header: "إجراءات",
      cell: (item: AddressArea) => (
        <ToggleAreaButton id={item.id} isActive={item.is_active} />
      ),
    },
  ];

  return (
    <DataTable
      data={data}
      columns={columns}
      searchKey="name_ar"
      searchPlaceholder="بحث عن منطقة..."
      mobileCard={(item) => (
        <Card className="mb-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="font-bold text-lg">{item.name_ar}</p>
              <div className="mt-1">
                <Badge variant={item.is_active ? "default" : "secondary"}>
                  {item.is_active ? "نشط" : "غير نشط"}
                </Badge>
              </div>
            </div>
            <ToggleAreaButton id={item.id} isActive={item.is_active} />
          </CardContent>
        </Card>
      )}
    />
  );
}
