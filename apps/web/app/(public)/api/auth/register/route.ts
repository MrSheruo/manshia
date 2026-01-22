import { NextResponse } from "next/server";
import { z } from "zod";
import * as argon2 from "argon2";
import { hashNationalId, createSession } from "@/lib/auth";
import * as UserQueries from "@/lib/db/users";
import sql from "@/lib/db";

// Inlined schema to avoid workspace package resolution issues
const registerSchema = z.object({
  full_name_ar: z.string().min(4).max(120),
  national_id: z
    .string()
    .length(14)
    .regex(/^[23]\d{13}$/),
  password: z.string().min(8),
  email: z.string().optional().nullable(),
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/)
    .optional()
    .nullable(),
  address_area_id: z.string().uuid().optional().nullable(),
});

// Inlined function to avoid workspace package resolution issues
function deriveBirthDate(nationalId: string): Date | null {
  if (!nationalId || nationalId.length !== 14) return null;
  const centuryCode = parseInt(nationalId.substring(0, 1));
  const yearPart = parseInt(nationalId.substring(1, 3));
  const month = parseInt(nationalId.substring(3, 5));
  const day = parseInt(nationalId.substring(5, 7));

  let year: number;
  if (centuryCode === 2) {
    year = 1900 + yearPart;
  } else if (centuryCode === 3) {
    year = 2000 + yearPart;
  } else {
    return null;
  }

  // Use UTC to avoid timezone issues
  // Month is 0-indexed in Date.UTC as well
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const result = registerSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "بيانات غير صالحة", details: result.error.flatten() },
        { status: 400 },
      );
    }

    const {
      full_name_ar,
      national_id,
      password,
      email,
      phone,
      address_area_id,
    } = result.data;

    // Derive birth date from national ID
    const birthDate = deriveBirthDate(national_id);
    if (!birthDate) {
      return NextResponse.json(
        { error: "الرقم القومي غير صالح (تاريخ الميلاد)" },
        { status: 400 },
      );
    }

    // Check for duplicates
    const nationalIdHash = hashNationalId(national_id);
    const existing = await UserQueries.findUserByIdentifier(
      email,
      phone,
      nationalIdHash,
    );

    if (existing.length > 0) {
      return NextResponse.json(
        {
          error:
            "المستخدم موجود بالفعل (الرقم القومي أو البريد الإلكتروني أو الهاتف)",
        },
        { status: 409 },
      );
    }

    // Hash password using argon2
    const passwordHash = await argon2.hash(password);

    const [{ exists }] = await sql`
    SELECT EXISTS (SELECT 1 FROM users);
    `;
    console.log(
      await sql`
    SELECT EXISTS (SELECT 1 FROM users);
    `,
    );
    console.log(exists);

    const isFirstUser = !exists;
    console.log(isFirstUser);

    // Create user
    const [user] = await UserQueries.createUser({
      full_name_ar,
      national_id_hash: nationalIdHash,
      national_id_last4: national_id.slice(-4),
      birth_date: birthDate.toISOString().substring(0, 10),
      email: email || null,
      phone: phone || null,
      role: isFirstUser ? "admin" : "user",
      password_hash: passwordHash,
      address_area_id: address_area_id || null,
    });

    // Create session and set cookie
    await createSession(user.id);

    return NextResponse.json({
      message: "تم التسجيل بنجاح",
      user: {
        id: user.id,
        name: user.full_name_ar,
        role: user.role,
      },
    });
  } catch (error: unknown) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
