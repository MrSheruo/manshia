import { getAllPolls } from "@/lib/db/polls";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { PollsTable } from "@/components/dashboard-ui/tables/polls-table";
import { CreatePollDialogSimple } from "@/components/dashboard-ui/add-poll";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

export default async function PollsPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) redirect("/");

  const data = await getAllPolls();

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-2xl font-bold">إدارة الاستطلاعات</h1>
        </div>
        <CreatePollDialogSimple />
      </div>

      <PollsTable data={data} />
    </div>
  );
}
