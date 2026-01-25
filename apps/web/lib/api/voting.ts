"use client";

import type {
  SubmitVoteInput,
  VoteResponse,
  VoteCountsResponse,
  UserVoteResponse,
} from "@manshya/shared";

const VOTING_API_URL =
  process.env.NEXT_PUBLIC_VOTING_API_URL || "http://localhost:3010";

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get("content-type") || "";
  const text = await response.text();
  if (!text) return null;
  if (!contentType.includes("application/json")) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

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
    credentials: "include",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = (await parseJsonSafe<any>(response)) ?? {};
    throw new Error(
      error?.error?.message || "فشل في إرسال التصويت",
    );
  }

  const data = await parseJsonSafe<VoteResponse>(response);
  if (!data) {
    throw new Error("فشل في إرسال التصويت");
  }
  return data;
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

  const data = await parseJsonSafe<VoteCountsResponse>(response);
  if (!data) {
    throw new Error("فشل في جلب نتائج التصويت");
  }
  return data;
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
    if (response.status === 401) {
      return { vote: null };
    }
    throw new Error("فشل في جلب تصويتك");
  }

  const data = await parseJsonSafe<UserVoteResponse>(response);
  return data ?? { vote: null };
}
