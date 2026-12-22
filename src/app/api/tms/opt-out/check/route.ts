
import { NextResponse } from "next/server";
import { isOptedOut } from "@/lib/opt-out";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const awb = searchParams.get("awb");

    if (!awb || !/^[a-zA-Z0-9-]{5,40}$/.test(awb)) {
      return NextResponse.json(
        { success: false, error: "Valid AWB is required" },
        { status: 400 }
      );
    }

    const optedOut = await isOptedOut(awb);

    return NextResponse.json({
      success: true,
      awb,
      optedOut,
      messagingAllowed: !optedOut,
    });
  } catch (error) {
    console.error("Opt-out check error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to check opt-out status" },
      { status: 500 }
    );
  }
}
