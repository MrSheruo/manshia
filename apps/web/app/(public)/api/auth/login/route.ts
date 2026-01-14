import { NextResponse } from "next/server";
import { z } from "zod";
import * as argon2 from "argon2";
import { hashNationalId, createSession } from "@/lib/auth";
import * as UserQueries from "@/lib/db/users";

// Inlined schema to avoid workspace package resolution issues
const loginSchema = z.object({
  identifier: z.string().min(1, "مطلوب"),
  password: z.string().min(1, "مطلوب"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const result = loginSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }

    const { identifier, password } = result.data;

    // Determine identifier type and find user
    let user;
    if (identifier.includes("@")) {
      // Email login
      const users = await UserQueries.findUserByLoginIdentifier(
        identifier,
        null,
        null
      );
      user = users[0];
    } else if (identifier.length === 14 && /^\d+$/.test(identifier)) {
      // National ID login
      const hash = hashNationalId(identifier);
      const users = await UserQueries.findUserByLoginIdentifier(
        null,
        null,
        hash
      );
      user = users[0];
    } else {
      // Phone login
      const users = await UserQueries.findUserByLoginIdentifier(
        null,
        identifier,
        null
      );
      user = users[0];
    }

    if (!user) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة" },
        { status: 401 }
      );
    }

    if (user.status !== "active") {
      return NextResponse.json({ error: "الحساب غير مفعل" }, { status: 403 });
    }

    // Verify password using argon2
    const match = await argon2.verify(user.password_hash, password);
    if (!match) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة" },
        { status: 401 }
      );
    }

    // Create session and set cookie
    await createSession(user.id);

    return NextResponse.json({
      message: "تم تسجيل الدخول بنجاح",
      user: {
        id: user.id,
        name: user.full_name_ar,
        role: user.role,
      },
    });
  } catch (error: unknown) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
