
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "data",
      "ndr_events.jsonl"
    );

    const file = await readFile(filePath, "utf8");

    const shipments = file
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line));

    // Count NDR reasons
    const reasonCounts: Record<string, number> = {};

    for (const shipment of shipments) {
      const reason = shipment.reason_code || "UNKNOWN";

      reasonCounts[reason] =
        (reasonCounts[reason] || 0) + 1;
    }

    // Return only safe shipment fields.
    // Do not expose customer names, phone numbers or addresses.
    const safeShipments = shipments
      .slice(0, 50)
      .map((shipment) => ({
        awb: shipment.awb,
        brand: shipment.brand,
        reason: shipment.reason_code || "UNKNOWN",
        codAmount: shipment.cod_amount ?? null,
        paymentMode: shipment.payment_mode || "N/A",
        attemptNo: shipment.attempt_no ?? null,
        attemptedAt: shipment.attempted_at || null,
      }));

    return NextResponse.json({
      success: true,
      total: shipments.length,
      reasonCounts,
      shipments: safeShipments,
    });
  } catch (error) {
    console.error("Shipment API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load shipment data",
      },
      { status: 500 }
    );
  }
}
