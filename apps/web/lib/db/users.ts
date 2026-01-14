import { sql } from "../db";

/**
 * Find user by national ID hash, email, or phone (for duplicate checking)
 */
export async function findUserByIdentifier(
  email: string | null | undefined,
  phone: string | null | undefined,
  nationalIdHash: string
) {
  return sql`
    SELECT id FROM users 
    WHERE (national_id_hash = ${nationalIdHash}) 
       OR (email IS NOT NULL AND lower(email) = lower(${email || ""}))
       OR (phone IS NOT NULL AND phone = ${phone || ""})
    LIMIT 1
  `;
}

/**
 * Find user by login identifier (email, phone, or national ID hash)
 */
export async function findUserByLoginIdentifier(
  email: string | null,
  phone: string | null,
  nationalIdHash: string | null
) {
  if (email) {
    return sql`SELECT * FROM users WHERE lower(email) = lower(${email}) LIMIT 1`;
  }
  if (nationalIdHash) {
    return sql`SELECT * FROM users WHERE national_id_hash = ${nationalIdHash} LIMIT 1`;
  }
  if (phone) {
    return sql`SELECT * FROM users WHERE phone = ${phone} LIMIT 1`;
  }
  return [];
}

/**
 * Create a new user
 */
export async function createUser(data: {
  full_name_ar: string;
  national_id_hash: string;
  national_id_last4: string;
  birth_date: string;
  email: string | null;
  phone: string | null;
  role: "admin" | "user";
  password_hash: string;
  address_area_id?: string | null;
}) {
  return sql`
    INSERT INTO users (
      full_name_ar, 
      national_id_hash, 
      national_id_last4, 
      birth_date, 
      email, 
      phone,
      role,
      password_hash,
      address_area_id
    ) VALUES (
      ${data.full_name_ar},
      ${data.national_id_hash},
      ${data.national_id_last4},
      ${data.birth_date},
      ${data.email},
      ${data.phone},
      ${data.role},
      ${data.password_hash},
      ${data.address_area_id || null}
    ) 
    RETURNING id, full_name_ar, role, status
  `;
}
