import { NextResponse } from "next/server";
import * as AddressQueries from "@/lib/db/address";

export async function GET() {
  try {
    const areas = await AddressQueries.getActiveAddressAreas();

    return NextResponse.json({ areas });
  } catch (error: unknown) {
    console.error("Get address areas error:", error);
    return NextResponse.json({ error: "حدث خطأ داخلي" }, { status: 500 });
  }
}
