import { sql } from "../db";

/**
 * Get all active address areas for registration dropdown
 */
export async function getActiveAddressAreas() {
  return sql`
    SELECT id, name_ar 
    FROM address_areas 
    WHERE is_active = true
    ORDER BY name_ar
  `;
}
