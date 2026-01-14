import { sql } from "@/lib/db";

export type VoteType = "single_choice" | "points_allocation";

export async function insertPoll(tx: typeof sql, input: {
  title: string;
  description: string;
  vote_type: VoteType;
  points_total: number | null;
  created_by: string;
}) {
  const rows = await tx<{ id: string }[]>`
    INSERT INTO polls (title, description, vote_type, points_total, created_by)
    VALUES (${input.title}, ${input.description}, ${input.vote_type}, ${input.points_total}, ${input.created_by})
    RETURNING id
  `;
  return rows[0]?.id as string | undefined;
}

export async function insertPollOptions(tx: typeof sql, pollId: string, labels: string[]) {
  for (let i = 0; i < labels.length; i++) {
    await tx`
      INSERT INTO poll_options (poll_id, label, sort_order)
      VALUES (${pollId}, ${labels[i]}, ${i})
    `;
  }
}

export async function insertAudit(tx: typeof sql, input: {
  actor_id: string;
  action: string;
  entity: string;
  entity_id: string;
  meta: any;
}) {
  await tx`
    INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta)
    VALUES (${input.actor_id}, ${input.action}, ${input.entity}, ${input.entity_id}, ${JSON.stringify(input.meta)})
  `;
}
