import { sql } from "@/lib/db";

export type VoteType = "single_choice" | "points_allocation";

export async function insertPoll(
  tx: typeof sql,
  input: {
    title: string;
    description: string;
    vote_type: VoteType;
    points_total: number | null;
    created_by: string;
  },
) {
  const rows = await tx<{ id: string }[]>`
    INSERT INTO polls (title, description, vote_type, points_total, created_by)
    VALUES (${input.title}, ${input.description}, ${input.vote_type}, ${input.points_total}, ${input.created_by})
    RETURNING id
  `;
  return rows[0]?.id as string | undefined;
}

export async function insertPollOptions(
  tx: typeof sql,
  pollId: string,
  labels: string[],
) {
  for (let i = 0; i < labels.length; i++) {
    await tx`
      INSERT INTO poll_options (poll_id, label, sort_order)
      VALUES (${pollId}, ${labels[i]}, ${i})
    `;
  }
}

export async function insertAudit(
  tx: typeof sql,
  input: {
    actor_id: string;
    action: string;
    entity: string;
    entity_id: string;
    meta: any;
  },
) {
  await tx`
    INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta)
    VALUES (${input.actor_id}, ${input.action}, ${input.entity}, ${
      input.entity_id
    }, ${JSON.stringify(input.meta)})
  `;
}

export type PollListResult = {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  vote_type: VoteType;
  created_at: Date;
  creator_name: string;
  vote_count: number;
  points_total: number | null;
};

export async function getAllPolls(limit = 50) {
  const rows = await sql`
    SELECT 
      p.id, 
      p.title, 
      p.description,
      (p.closed_at IS NULL) as is_active,
      p.vote_type,
      p.created_at,
      p.points_total,
      u.full_name_ar as creator_name,
      (SELECT count(*) FROM votes v WHERE v.poll_id = p.id) as vote_count
    FROM polls p
    LEFT JOIN users u ON p.created_by = u.id
    ORDER BY p.created_at DESC
    LIMIT ${limit}
  `;
  return rows as unknown as PollListResult[];
}

export type PollDetailResult = PollListResult & {
  description: string;
  closed_at: Date | null;
  total_votes: number;
  options: {
    id: string;
    label: string;
    vote_count: number;
  }[];
};

export async function getPollWithStats(
  id: string,
): Promise<PollDetailResult | null> {
  const poll = await sql`
    SELECT 
      p.*, 
      u.full_name_ar as creator_name,
      (SELECT count(*) FROM votes v WHERE v.poll_id = p.id) as total_votes
    FROM polls p
    LEFT JOIN users u ON p.created_by = u.id
    WHERE p.id = ${id}
    LIMIT 1
  `;

  if (!poll.length) return null;

  const options = await sql`
    SELECT 
      o.id, 
      o.label, 
      (COUNT(vsc.vote_id) + COUNT(vpa.vote_id)) as vote_count
    FROM poll_options o
    LEFT JOIN vote_single_choice vsc ON vsc.option_id = o.id
    LEFT JOIN vote_point_allocations vpa ON vpa.option_id = o.id
    WHERE o.poll_id = ${id}
    GROUP BY o.id, o.label
    ORDER BY o.sort_order ASC
  `;

  // We need to match the Shape of PollDetailResult
  const p = poll[0];
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    vote_type: p.vote_type as VoteType,
    created_at: p.created_at,
    closed_at: p.closed_at,
    is_active: !p.closed_at,
    creator_name: p.creator_name,
    vote_count: Number(p.total_votes),
    total_votes: Number(p.total_votes),
    points_total: p.points_total,
    options: options.map((o) => ({
      id: o.id,
      label: o.label,
      vote_count: Number(o.vote_count),
    })),
  };
}

export async function closePoll(id: string) {
  await sql`
    UPDATE polls 
    SET closed_at = now()
    WHERE id = ${id} AND closed_at IS NULL
  `;
}
