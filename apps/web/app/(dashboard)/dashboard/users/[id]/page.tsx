import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { getUserById } from "@/lib/db/users";
import { notFound, redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { Badge } from "@/components/shadcn/badge";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { UpdateRoleButton } from "./update-role-button";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

export default async function UserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) redirect("/");

  const { id } = await params;
  const user = await getUserById(id);

  if (!user) notFound();

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <h1 className="text-2xl font-bold">تفاصيل المستخدم</h1>
      </div>
      <div className="flex items-center gap-2 text-muted-foreground">
        <Link href="/dashboard/users" className="hover:text-primary">
          المستخدمين
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-foreground font-medium">{user.full_name_ar}</span>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <span>بيانات المستخدم</span>
              <Badge
                variant={
                  user.role === "super_admin"
                    ? "default"
                    : user.role === "admin"
                    ? "destructive"
                    : "secondary"
                }
              >
                {user.role === "super_admin"
                  ? "مدير أعلى"
                  : user.role === "admin"
                  ? "مسؤول"
                  : "مستخدم"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted-foreground">الاسم الكامل:</span>
              <span className="font-medium">{user.full_name_ar}</span>

              <span className="text-muted-foreground">رقم الهاتف:</span>
              <span className="font-medium">{user.phone}</span>

              <span className="text-muted-foreground">
                البريد الإلكتروني:
              </span>
              <span className="font-medium">{user.email || "-"}</span>

              <span className="text-muted-foreground">المنطقة:</span>
              <span className="font-medium">{user.area_name || "-"}</span>

              <span className="text-muted-foreground">تاريخ الميلاد:</span>
              <span className="font-medium">
                {user.birth_date
                  ? new Date(user.birth_date).toLocaleDateString("ar-EG")
                  : "-"}
              </span>

              <span className="text-muted-foreground">تاريخ التسجيل:</span>
              <div className="font-medium" dir="ltr">
                {new Date(user.created_at).toLocaleDateString()}
              </div>
            </div>

            <div className="pt-4 border-t">
              <h4 className="text-sm font-semibold mb-3">
                تعديل الصلاحيات
              </h4>
              <UpdateRoleButton userId={user.id} currentRole={user.role} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">إحصائيات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-muted-foreground">
              <p>سجل النشاط والتصويتات سيظهر هنا قريبًا.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
