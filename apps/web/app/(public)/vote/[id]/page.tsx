import { notFound } from "next/navigation";
import Link from "next/link";
import { getPollWithStats } from "@/lib/db/polls";
import { getSession } from "@/lib/auth";
import { Button } from "@/components/shadcn/button";
import { Badge } from "@/components/shadcn/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/shadcn/card";
import { ArrowRight, Clock, CheckCircle2, User, Calendar } from "lucide-react";
import { PollDetailClient } from "./client";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PollDetailPage({ params }: Props) {
  const { id } = await params;
  const poll = await getPollWithStats(id);

  if (!poll) {
    notFound();
  }

  const session = await getSession();
  const isLoggedIn = !!session;
  const isActive = poll.is_active;

  return (
    <div className="container mx-auto px-4 py-24 min-h-screen">
      <div className="max-w-4xl mx-auto">
        {/* Back button */}
        <Link href="/vote" className="inline-block mb-6">
          <Button variant="ghost" size="sm">
            <ArrowRight className="h-4 w-4 ml-2" />
            العودة للتصويتات
          </Button>
        </Link>

        {/* Poll Header */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={isActive ? "default" : "secondary"}>
                  {isActive ? (
                    <>
                      <Clock className="h-3 w-3 ml-1" />
                      مفتوح للتصويت
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3 ml-1" />
                      مغلق
                    </>
                  )}
                </Badge>
                <Badge variant="outline">
                  {poll.vote_type === "single_choice"
                    ? "اختيار واحد"
                    : "توزيع نقاط"}
                </Badge>
              </div>
            </div>
            <CardTitle className="text-3xl">{poll.title}</CardTitle>
            {poll.description && (
              <CardDescription className="text-base mt-2">
                {poll.description}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              {poll.creator_name && (
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span>{poll.creator_name}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>
                  {new Date(poll.created_at).toLocaleDateString("ar-EG", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Client-side voting and results */}
        <PollDetailClient
          pollId={poll.id}
          voteType={poll.vote_type}
          options={poll.options}
          pointsTotal={poll.points_total}
          isActive={isActive}
          isLoggedIn={isLoggedIn}
          initialTotalVotes={poll.total_votes}
        />
      </div>
    </div>
  );
}
