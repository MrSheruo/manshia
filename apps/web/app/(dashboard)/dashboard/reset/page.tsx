import { getSession } from "@/lib/auth";
import { isSuperAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { SidebarTrigger } from "@/components/shadcn/sidebar";
import { ResetDatabaseClient } from "./reset-client";

export default async function ResetDatabasePage() {
  const session = await getSession();
  if (!session || !isSuperAdminRole(session.role)) {
    redirect("/");
  }

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <h1 className="text-2xl font-bold">إعادة ضبط قاعدة البيانات</h1>
      </div>

      <ResetDatabaseClient />
    </div>
  );
}
