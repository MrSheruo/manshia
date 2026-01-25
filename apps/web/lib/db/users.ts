import { sql } from "../db";
import type { UserRole } from "../roles";

export interface User {
  id: string;
  full_name_ar: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: Date;
  address_area_id?: string;
  area_name?: string;
}

/**
 * Admin: Get all users with filters
 */
export async function getAllUsers(limit = 100) {
  const rows = await sql`
    SELECT 
      u.id, 
      u.full_name_ar, 
      u.email, 
      u.phone, 
      u.role, 
      u.created_at,
      u.address_area_id,
      a.name_ar as area_name
    FROM users u
    LEFT JOIN address_areas a ON u.address_area_id = a.id
    ORDER BY u.created_at DESC
    LIMIT ${limit}
  `;
  return rows as unknown as User[];
}

export async function updateUserRole(
  userId: string,
  newRole: "admin" | "user",
) {
  await sql`
    UPDATE users 
    SET role = ${newRole}
    WHERE id = ${userId}
  `;
}

export interface UserDetail extends User {
  national_id_hash: string;
  national_id_last4: string;
  birth_date: string;
  password_hash: string;
  // status column removed as it does not exist in the schema
}

export async function getUserById(id: string): Promise<UserDetail | undefined> {
  const rows = await sql`
    SELECT u.*, a.name_ar as area_name
    FROM users u
    LEFT JOIN address_areas a ON u.address_area_id = a.id
    WHERE u.id = ${id}
    LIMIT 1
  `;
  return rows[0] as unknown as UserDetail | undefined;
}
/**
 * Find user by national ID hash, email, or phone (for duplicate checking)
 */
export async function findUserByIdentifier(
  email: string | null | undefined,
  phone: string | null | undefined,
  nationalIdHash: string,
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
  nationalIdHash: string | null,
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
  role: UserRole;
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
    RETURNING id, full_name_ar, role
  `;
}

export async function updateUserProfile(
  userId: string,
  data: {
    phone?: string | null;
    address_area_id?: string | null;
  },
) {
  await sql`
    UPDATE users
    SET 
      phone = ${data.phone ?? null},
      address_area_id = ${data.address_area_id ?? null},
      updated_at = now()
    WHERE id = ${userId}
  `;
}
