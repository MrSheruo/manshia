"use client";

import type {
  SubmitVoteInput,
  VoteResponse,
  VoteCountsResponse,
  UserVoteResponse,
} from "@manshya/shared";

const VOTING_API_URL =
  process.env.NEXT_PUBLIC_VOTING_API_URL || "http://localhost:3001";

/**
 * Submit a vote to the voting service
 */
export async function submitVote(
  input: SubmitVoteInput,
): Promise<VoteResponse> {
  const response = await fetch(`${VOTING_API_URL}/api/votes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include", // Send cookies for auth
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error?.message || "فشل في إرسال التصويت");
  }

  return response.json();
}

/**
 * Get vote counts for a poll
 */
export async function getVoteCounts(
  pollId: string,
): Promise<VoteCountsResponse> {
  const response = await fetch(`${VOTING_API_URL}/api/votes/${pollId}/counts`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("فشل في جلب نتائج التصويت");
  }

  return response.json();
}

/**
 * Get current user's vote for a poll
 */
export async function getMyVote(pollId: string): Promise<UserVoteResponse> {
  const response = await fetch(
    `${VOTING_API_URL}/api/votes/${pollId}/my-vote`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    // If 401, user is not logged in - return null vote
    if (response.status === 401) {
      return { vote: null };
    }
    throw new Error("فشل في جلب تصويتك");
  }

  return response.json();
}
