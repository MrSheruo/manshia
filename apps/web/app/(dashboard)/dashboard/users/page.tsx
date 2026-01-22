import { getAllUsers } from "@/lib/db/users";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { UsersTable } from "@/components/dashboard-ui/tables/users-table";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

export default async function UsersPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/");

  const data = await getAllUsers();

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-2xl font-bold">إدارة المستخدمين</h1>
        </div>
      </div>

      <UsersTable data={data} />
    </div>
  );
}
