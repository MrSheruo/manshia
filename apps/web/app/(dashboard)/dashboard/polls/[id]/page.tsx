import { getPollWithStats } from "@/lib/db/polls";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";
import { redirect, notFound } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Progress } from "@/components/shadcn/progress";
import { ChevronRight, Ban, Calendar } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { arEG } from "date-fns/locale";
import { ClosePollButton } from "./close-button";
import { SidebarTrigger } from "@/components/shadcn/sidebar";

export default async function PollDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || !isAdminRole(session.role)) redirect("/");

  const { id } = await params;
  const poll = await getPollWithStats(id);

  if (!poll) notFound();

  const isActive = !poll.closed_at;
  const totalVotes = Number(poll.total_votes || 0);

  return (
    <div className="flex flex-col p-6 gap-6 w-full animate-in fade-in">
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <h1 className="text-2xl font-bold">تفاصيل الاستطلاع</h1>
      </div>

      {/* Breadcrumb / Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Link href="/dashboard/polls" className="hover:text-primary">
            الاستطلاعات
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-foreground font-medium truncate max-w-50">
            {poll.title}
          </span>
        </div>

        {isActive && <ClosePollButton pollId={poll.id} />}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Info */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <CardTitle className="text-xl">{poll.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    بواسطة {poll.creator_name}
                  </p>
                </div>
                <Badge variant={isActive ? "default" : "secondary"}>
                  {isActive ? "نشط" : "مغلق"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted/50 rounded-lg text-sm leading-relaxed">
                {poll.description}
              </div>

              <div className="flex gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(poll.created_at), "dd MMMM yyyy", {
                    locale: arEG,
                  })}
                </span>
                <span>•</span>
                <span>
                  {poll.vote_type === "single_choice"
                    ? "تصويت خيار واحد"
                    : "توزيع نقاط"}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <Card>
            <CardHeader>
              <CardTitle>نتائج التصويت ({totalVotes} صوت)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {poll.options.map((opt: any) => {
                const votes = Number(opt.vote_count || 0);
                const percentage =
                  totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

                return (
                  <div key={opt.id} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{opt.label}</span>
                      <span className="text-muted-foreground">
                        {votes} صوت ({percentage}%)
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">بيانات إضافية</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-6 text-muted-foreground text-sm">
                سيتم إضافة تحليل المناطق لاحقاً.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
