import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
} from "@/components/shadcn/sidebar";
import { SessionInterface } from "@/lib/auth";
import { isSuperAdminRole } from "@/lib/roles";
import Link from "next/link";
import { Button } from "../shadcn/button";
import {
  Activity,
  ExternalLink,
  LayoutDashboard,
  MapPinned,
  ShieldAlert,
  User,
  Users,
  Vote,
} from "lucide-react";

export function AppSidebar({ session }: { session: SessionInterface }) {
  return (
    <Sidebar side="right">
      <SidebarHeader>
        <p className="text-lg font-bold">مرحبا {session.full_name_ar} 👋</p>
      </SidebarHeader>
      <SidebarContent className="mt-16">
        <SidebarGroup>
          <SidebarGroupContent>
            <div className="flex flex-col gap-2">
              <Link href="/dashboard">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  لوحة التحكم
                </Button>
              </Link>
              <Link href="/dashboard/profile">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <User className="w-4 h-4" />
                  الملف الشخصي
                </Button>
              </Link>
              <Link href="/dashboard/areas">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <MapPinned className="w-4 h-4" />
                  المناطق
                </Button>
              </Link>
              <Link href="/dashboard/users">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <Users className="w-4 h-4" />
                  المستخدمين
                </Button>
              </Link>
              <Link href="/dashboard/polls">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <Vote className="w-4 h-4" />
                  الاستطلاعات
                </Button>
              </Link>
              <Link href="/dashboard/audit-logs">
                <Button variant="ghost" className="w-full justify-start gap-2">
                  <Activity className="w-4 h-4" />
                  سجل العمليات
                </Button>
              </Link>
              {isSuperAdminRole(session.role) && (
                <Link href="/dashboard/reset">
                  <Button variant="ghost" className="w-full justify-start gap-2">
                    <ShieldAlert className="w-4 h-4" />
                    إعادة ضبط قاعدة البيانات
                  </Button>
                </Link>
              )}
              <Link href="/vote">
                <Button
                  variant="secondary"
                  className="w-full justify-start gap-2 mt-4"
                >
                  <ExternalLink className="w-4 h-4" />
                  واجهة التصويت
                </Button>
              </Link>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <form action="/api/auth/logout" method="POST">
          <Button variant="destructive" className="w-full">
            تسجيل الخروج
          </Button>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}
