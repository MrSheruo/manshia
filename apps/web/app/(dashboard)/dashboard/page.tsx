import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import {
  getDashboardStats,
  getActiveAreasStats,
  getRecentActivity,
} from "@/lib/db/stats";

// Components
import { SidebarTrigger } from "@/components/shadcn/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { StatsCard } from "@/components/dashboard-ui/stats-card";
import { CreateAddressAreaDialog } from "@/components/dashboard-ui/add-area";
import { CreatePollDialogSimple } from "@/components/dashboard-ui/add-poll";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";

// Icons
import { Users, Vote, FileBarChart, Activity, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();

  if (!session || !isAdminRole(session.role)) {
    redirect("/");
  }

  // Parallel data fetching
  const [stats, activeAreas, recentActivity] = await Promise.all([
    getDashboardStats(),
    getActiveAreasStats(),
    getRecentActivity(),
  ]);

  return (
    <div className="flex flex-col p-4 w-full gap-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <h1 className="text-2xl font-bold tracking-tight">لوحة التحكم</h1>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <CreateAddressAreaDialog />
          <CreatePollDialogSimple />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="إجمالي المستخدمين"
          value={stats.usersTotal}
          icon={Users}
          trend={stats.usersGrowth}
          description="مقارنة بـ 7 أيام"
        />
        <StatsCard
          title="الاستطلاعات النشطة"
          value={stats.pollsActive}
          icon={Activity}
          description={`من أصل ${stats.pollsTotal} استطلاع`}
        />
        <StatsCard
          title="إجمالي التصويتات"
          value={stats.votesTotal}
          icon={Vote}
        />
        <StatsCard
          title="تصويتات اليوم"
          value={stats.votesToday}
          icon={FileBarChart}
          description="في آخر 24 ساعة"
          className="bg-primary/5 border-primary/20"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Active Areas */}
        <Card className="col-span-4 lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-lg">أنشط المناطق</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activeAreas.map((area) => (
                <div
                  key={area.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center">
                      <MapPin className="h-4 w-4 opacity-50" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {area.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {area.userCount} مستخدم
                      </p>
                    </div>
                  </div>
                  <div className="font-medium text-sm">{area.percentage}%</div>
                </div>
              ))}
              {activeAreas.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  لا توجد بيانات بعد
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="col-span-3 lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">النشاط الأخير</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {recentActivity.map((item) => (
                <div key={item.id} className="flex gap-4 items-start">
                  <div className="mt-1 h-2 w-2 rounded-full bg-primary shrink-0" />
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground leading-snug">
                      {item.description}
                    </p>
                    <p className="text-xs text-muted-foreground opacity-70">
                      {new Intl.DateTimeFormat("ar-EG", {
                        hour: "numeric",
                        minute: "numeric",
                        day: "numeric",
                        month: "short",
                      }).format(item.created_at)}
                    </p>
                  </div>
                </div>
              ))}
              {recentActivity.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  لا يوجد نشاط حديث
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
