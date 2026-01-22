import { getAuditLogs } from "@/lib/db/audit";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AuditLogsTable } from "@/components/dashboard-ui/tables/audit-logs-table";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

export default async function AuditLogsPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/");

  const data = await getAuditLogs();

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-2xl font-bold">سجل العمليات</h1>
        </div>
      </div>

      <AuditLogsTable data={data} />
    </div>
  );
}
