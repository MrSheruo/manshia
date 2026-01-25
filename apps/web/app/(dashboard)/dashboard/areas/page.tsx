import { getAddressAreas } from "@/lib/db/address";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect } from "next/navigation";
import { AreasTable } from "@/components/dashboard-ui/tables/areas-table";
import { CreateAddressAreaDialog } from "@/components/dashboard-ui/add-area";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

// Using a Client Component for the toggle button to keep the page Server-Side
// We will create toggle-button.tsx next

export default async function AreasPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) redirect("/");

  const data = await getAddressAreas();

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-2xl font-bold">إدارة المناطق</h1>
        </div>
        <CreateAddressAreaDialog />
      </div>

      <AreasTable data={data} />
    </div>
  );
}
