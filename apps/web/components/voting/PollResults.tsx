"use client";

import { Progress } from "@/components/shadcn/progress";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { BarChart3 } from "lucide-react";

export interface PollOption {
  id: string;
  label: string;
  voteCount: number;
}

export interface PollResultsProps {
  options: PollOption[];
  totalVotes: number;
  showCounts?: boolean;
}

export function PollResults({
  options,
  totalVotes,
  showCounts = true,
}: PollResultsProps) {
  // Sort options by vote count (highest first)
  const sortedOptions = [...options].sort((a, b) => b.voteCount - a.voteCount);

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          نتائج التصويت
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sortedOptions.map((option, index) => {
          const percentage =
            totalVotes > 0
              ? Math.round((option.voteCount / totalVotes) * 100)
              : 0;

          return (
            <div key={option.id} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium flex items-center gap-2">
                  {index === 0 && totalVotes > 0 && (
                    <span className="text-primary">🏆</span>
                  )}
                  {option.label}
                </span>
                <div className="flex items-center gap-2 text-muted-foreground">
                  {showCounts && <span>{option.voteCount} صوت</span>}
                  <span className="font-semibold text-foreground min-w-11.25 text-left">
                    {percentage}%
                  </span>
                </div>
              </div>
              <Progress value={percentage} className="h-2" />
            </div>
          );
        })}

        {totalVotes === 0 && (
          <p className="text-center text-muted-foreground py-4">
            لا توجد أصوات حتى الآن
          </p>
        )}

        {totalVotes > 0 && (
          <div className="pt-2 border-t text-center text-sm text-muted-foreground">
            إجمالي الأصوات:{" "}
            <span className="font-semibold text-foreground">{totalVotes}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
