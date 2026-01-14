import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SidebarTrigger } from "@/components/shadcn/sidebar";
import { Button } from "@/components/shadcn/button";

import { ThemeToggle } from "@/components/theme-toggle";
import { StatsCard } from "@/components/dashboard-ui/stats-card";
import { CreateAddressAreaDialog } from "@/components/dashboard-ui/add-area";
import { CreatePollDialogSimple } from "@/components/dashboard-ui/add-poll";

export default async function DashboardPage() {
  const session = await getSession();

  if (!session || session.role !== "admin") {
    redirect("/");
  }

  return (
    <div className="flex flex-col p-4 gap-16 w-full  h-full overflow-hidden">
      <div className="flex justify-between w-full h-fit p-2">
        <div>
          <SidebarTrigger />
          <ThemeToggle />
        </div>
        <div className="flex gap-2">
          <CreateAddressAreaDialog />
          <CreatePollDialogSimple />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <StatsCard title="عدد المستخدمين" data="1" />
        <StatsCard
          title="عدد التصويتات"
          data="28"
          footer="عدد التصويتات القديمة والحالية"
        />
      </div>
    </div>
  );
}
