"use client";

import { useState, useEffect } from "react";
import { PollVoteForm } from "@/components/voting/PollVoteForm";
import { PollResults } from "@/components/voting/PollResults";
import { getVoteCounts, getMyVote } from "@/lib/api/voting";
import { Skeleton } from "@/components/shadcn/skeleton";
import type { VoteType } from "@manshya/shared";

interface PollOption {
  id: string;
  label: string;
  vote_count: number;
}

interface PollDetailClientProps {
  pollId: string;
  voteType: VoteType;
  options: PollOption[];
  pointsTotal?: number | null;
  isActive: boolean;
  isLoggedIn: boolean;
  initialTotalVotes: number;
}

export function PollDetailClient({
  pollId,
  voteType,
  options,
  pointsTotal,
  isActive,
  isLoggedIn,
  initialTotalVotes,
}: PollDetailClientProps) {
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(options.map((o) => [o.id, o.vote_count])),
  );
  const [totalVotes, setTotalVotes] = useState(initialTotalVotes);
  const [myVote, setMyVote] = useState<{
    choice?: string;
    allocations?: { optionId: string; points: number }[];
  } | null>(null);
  const [isLoadingMyVote, setIsLoadingMyVote] = useState(isLoggedIn);

  // Fetch user's existing vote
  useEffect(() => {
    if (!isLoggedIn) return;

    getMyVote(pollId)
      .then((data) => {
        if (data.vote) {
          setMyVote({
            choice: data.vote.choice,
            allocations: data.vote.allocations,
          });
        }
      })
      .catch(console.error)
      .finally(() => setIsLoadingMyVote(false));
  }, [pollId, isLoggedIn]);

  // Handle successful vote - update counts
  const handleVoteSuccess = (newCounts: Record<string, number>) => {
    setVoteCounts(newCounts);
    setTotalVotes(Object.values(newCounts).reduce((a, b) => a + b, 0));
  };

  // Prepare options for results display
  const resultsOptions = options.map((o) => ({
    id: o.id,
    label: o.label,
    voteCount: voteCounts[o.id] || 0,
  }));

  // Prepare options for vote form
  const formOptions = options.map((o) => ({
    id: o.id,
    label: o.label,
  }));

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Voting Form */}
      <div>
        {isLoadingMyVote ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <PollVoteForm
            pollId={pollId}
            voteType={voteType}
            options={formOptions}
            pointsTotal={pointsTotal}
            isActive={isActive}
            isLoggedIn={isLoggedIn}
            existingVote={myVote}
            onVoteSuccess={handleVoteSuccess}
          />
        )}
      </div>

      {/* Results */}
      <div>
        <PollResults
          options={resultsOptions}
          totalVotes={totalVotes}
          showCounts={true}
        />
      </div>
    </div>
  );
}
