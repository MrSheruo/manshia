import { sql } from "../db";

export interface AddressArea {
  id: string;
  name_ar: string;
  is_active: boolean;
  created_at: Date;
}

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

/**
 * Admin: Get all areas
 */
export async function getAddressAreas() {
  const rows = await sql`
    SELECT id, name_ar, is_active, created_at 
    FROM address_areas 
    ORDER BY is_active DESC, name_ar ASC
  `;
  return rows as unknown as AddressArea[];
}

export async function toggleAreaActive(id: string, currentState: boolean) {
  await sql`
    UPDATE address_areas 
    SET is_active = ${!currentState}
    WHERE id = ${id}
  `;
}
