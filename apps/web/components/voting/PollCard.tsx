"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/shadcn/card";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Vote, Users, Clock, CheckCircle2 } from "lucide-react";

export type VoteType = "single_choice" | "points_allocation";

export interface PollCardProps {
  id: string;
  title: string;
  description?: string;
  voteType: VoteType;
  isActive: boolean;
  voteCount: number;
  creatorName?: string;
  createdAt?: Date;
}

const voteTypeLabels: Record<VoteType, string> = {
  single_choice: "اختيار واحد",
  points_allocation: "توزيع نقاط",
};

export function PollCard({
  id,
  title,
  description,
  voteType,
  isActive,
  voteCount,
  creatorName,
}: PollCardProps) {
  return (
    <Card className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:border-primary/30">
      {/* Gradient accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-primary to-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />

      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <Badge
            variant={isActive ? "default" : "secondary"}
            className="text-xs"
          >
            {isActive ? (
              <>
                <Clock className="h-3 w-3 ml-1" />
                مفتوح
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3 ml-1" />
                مغلق
              </>
            )}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {voteTypeLabels[voteType]}
          </Badge>
        </div>
        <CardTitle className="text-xl mt-3 leading-tight">{title}</CardTitle>
        {description && (
          <CardDescription className="line-clamp-2 mt-2">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>{voteCount} صوت</span>
          </div>
          {creatorName && (
            <span className="truncate max-w-30">{creatorName}</span>
          )}
        </div>

        <Link href={`/vote/${id}`}>
          <Button
            variant="secondary"
            className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
          >
            <Vote className="h-4 w-4 ml-2" />
            عرض التفاصيل
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
