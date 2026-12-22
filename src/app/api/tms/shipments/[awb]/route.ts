
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ awb: string }>;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS configuration is missing",
        },
        { status: 500 }
      );
    }

    const { awb } = await context.params;

    if (!/^[a-zA-Z0-9-]{5,40}$/.test(awb)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid AWB number",
        },
        { status: 400 }
      );
    }

    let response: Response | undefined;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              Accept: "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }
        );

        const retryable =
          response.status === 429 ||
          [500, 502, 503, 504].includes(response.status);

        if (!retryable || attempt === 3) {
          break;
        }

        const retryAfter = Number(
          response.headers.get("Retry-After") || "0"
        );

        const delay =
          response.status === 429 && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : attempt * 1000;

        await wait(delay);
      } catch (error) {
        if (attempt === 3) {
          throw error;
        }

        await wait(attempt * 1000);
      }
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS shipment request failed after retries",
          statusCode: response?.status || 500,
          retryAfter:
            response?.headers.get("Retry-After") || null,
        },
        { status: response?.status || 500 }
      );
    }

    const result = await response.json();
    const shipment = result.shipment || result.data || result;

    const safeShipment = {
      awb: shipment.awb || awb,
      status: shipment.status || null,
      brand: shipment.brand || null,
      paymentMode: shipment.payment_mode || null,
      codAmount: shipment.cod_amount ?? null,

      timeline: Array.isArray(shipment.timeline)
        ? shipment.timeline.map((event: any) => ({
            status: event.event || event.status || null,
            timestamp: event.at || event.timestamp || null,
            detail: event.detail || null,
          }))
        : [],
    };

    return NextResponse.json({
      success: true,
      source: "TMS Sandbox",
      shipment: safeShipment,
      privacy: "Customer contact and address details are excluded.",
      retryEnabled: true,
    });
  } catch (error) {
    console.error("TMS shipment detail error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch shipment details after retries",
      },
      { status: 500 }
    );
  }
}
