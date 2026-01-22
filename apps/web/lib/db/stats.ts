import { sql } from "@/lib/db";
import { unstable_cache as cache } from "next/cache";

export interface DashboardStats {
  usersTotal: number;
  usersGrowth: number; // vs last 7 days
  pollsTotal: number;
  pollsActive: number;
  pollsClosed: number;
  votesTotal: number;
  votesToday: number;
}

export interface RecentActivity {
  id: string;
  type: "poll_created" | "vote_cast" | "user_joined";
  description: string;
  created_at: Date;
  meta?: any;
}

export interface AreaStat {
  id: string;
  name: string;
  userCount: number;
  percentage: number;
}

/**
 * Main Dashboard Stats Aggregator
 * Cached for 60 seconds to prevent DB hammering on refresh
 */
export const getDashboardStats = cache(
  async (): Promise<DashboardStats> => {
    // 1. Users Stats
    const usersTotalPromise = sql`SELECT count(*) FROM users`;
    const usersLast7Promise = sql`
      SELECT count(*) FROM users 
      WHERE created_at > (now() - interval '7 days')
    `;
    const usersPrev7Promise = sql`
      SELECT count(*) FROM users 
      WHERE created_at > (now() - interval '14 days') 
      AND created_at <= (now() - interval '7 days')
    `;

    // 2. Polls Stats
    const pollsTotalPromise = sql`SELECT count(*) FROM polls`;
    const pollsActivePromise = sql`SELECT count(*) FROM polls WHERE closed_at IS NULL`;

    // 3. Votes Stats (Assuming 'votes' table)
    const votesTotalPromise = sql`SELECT count(*) FROM votes`;
    const votesTodayPromise = sql`
      SELECT count(*) FROM votes 
      WHERE created_at > (now() - interval '24 hours')
    `;

    // Execute parallel
    const [
      [usersCount],
      [usersLast7],
      [usersPrev7],
      [pollsCount],
      [pollsActive],
      [votesCount],
      [votesToday],
    ] = await Promise.all([
      usersTotalPromise,
      usersLast7Promise,
      usersPrev7Promise,
      pollsTotalPromise,
      pollsActivePromise,
      votesTotalPromise,
      votesTodayPromise,
    ]);

    const uTotal = Number(usersCount?.count || 0);
    const uLast7 = Number(usersLast7?.count || 0);
    const uPrev7 = Number(usersPrev7?.count || 0);

    // Calculate growth % (avoid division by zero)
    let growth = 0;
    if (uPrev7 > 0) {
      growth = Math.round(((uLast7 - uPrev7) / uPrev7) * 100);
    } else if (uLast7 > 0) {
      growth = 100;
    }

    return {
      usersTotal: uTotal,
      usersGrowth: growth,
      pollsTotal: Number(pollsCount?.count || 0),
      pollsActive: Number(pollsActive?.count || 0),
      pollsClosed:
        Number(pollsCount?.count || 0) - Number(pollsActive?.count || 0),
      votesTotal: Number(votesCount?.count || 0),
      votesToday: Number(votesToday?.count || 0),
    };
  },
  ["dashboard-stats"],
  { revalidate: 60, tags: ["dashboard"] }
);

/**
 * Top Active Areas
 */
export async function getActiveAreasStats(): Promise<AreaStat[]> {
  // Join users with address_areas to count
  const rows = await sql`
    SELECT a.id, a.name_ar as name, count(u.id) as user_count
    FROM address_areas a
    LEFT JOIN users u ON u.address_area_id = a.id
    GROUP BY a.id, a.name_ar
    ORDER BY user_count DESC
    LIMIT 5
  `;

  const totalUsers = rows.reduce((sum, r) => sum + Number(r.user_count), 0);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    userCount: Number(r.user_count),
    percentage:
      totalUsers > 0
        ? Math.round((Number(r.user_count) / totalUsers) * 100)
        : 0,
  }));
}

/**
 * Recent Activity Feed
 * Combines recent polls and checking audit logs for a feed
 */
export async function getRecentActivity(): Promise<RecentActivity[]> {
  // Fetch recent audit logs
  const logs = await sql`
    SELECT 
      l.id,
      l.action,
      l.created_at,
      u.full_name_ar as actor_name
    FROM audit_logs l
    LEFT JOIN users u ON l.actor_id = u.id
    ORDER BY l.created_at DESC
    LIMIT 10
  `;

  return logs.map((log) => ({
    id: log.id,
    type: log.action.includes("poll") ? "poll_created" : "user_joined",
    description: `${log.actor_name} قام بعملية: ${log.action}`,
    created_at: new Date(log.created_at),
    meta: log.meta,
  }));
}
