import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await clearSession();

    return NextResponse.redirect(new URL("/", request.url));
  } catch (error: unknown) {
    console.error("Logout error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
