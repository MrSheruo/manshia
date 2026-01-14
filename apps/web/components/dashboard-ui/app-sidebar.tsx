import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
} from "@/components/shadcn/sidebar";
import { SessionInterface } from "@/lib/auth";
import Link from "next/link";
import { Button } from "../shadcn/button";

export function AppSidebar({ session }: { session: SessionInterface }) {
  return (
    <Sidebar side="right">
      <SidebarHeader>
        <p className="text-lg font-bold">مرحباََ {session.full_name_ar} 👋</p>
      </SidebarHeader>
      <SidebarContent className="mt-16">
        <SidebarGroup>
          <SidebarGroupContent>
            <Link href="/vote">
              <Button variant="link" className="text-lg">
                صفحة التصويت
              </Button>
            </Link>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Button variant="destructive" className="w-full">
          تسجيل الخروج
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
