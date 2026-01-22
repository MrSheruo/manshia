import { sql } from "@/lib/db";

export type AuditLog = {
  id: string;
  action: string;
  entity: string;
  entity_id: string;
  created_at: Date;
  actor_name: string;
  meta: any;
};

export async function getAuditLogs(limit = 100) {
  const rows = await sql`
    SELECT 
      l.id,
      l.action,
      l.entity,
      l.entity_id,
      l.created_at,
      l.meta,
      u.full_name_ar as actor_name
    FROM audit_logs l
    LEFT JOIN users u ON l.actor_id = u.id
    ORDER BY l.created_at DESC
    LIMIT ${limit}
  `;
  return rows as unknown as AuditLog[];
}
