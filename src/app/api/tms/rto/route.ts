
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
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

    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON request",
        },
        { status: 400 }
      );
    }

    const { awb, reason, customerConsent } = body;

    if (
      typeof awb !== "string" ||
      !/^[a-zA-Z0-9-]{5,40}$/.test(awb)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid AWB number",
        },
        { status: 400 }
      );
    }

    if (customerConsent !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "Customer confirmation is required before RTO",
          rtoRequested: false,
          consentRequired: true,
        },
        { status: 400 }
      );
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 200
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid RTO reason is required",
        },
        { status: 400 }
      );
    }

    let response: Response | undefined;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}/rto`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              Accept: "application/json",
              "Idempotency-Key": `${awb}-rto`,
            },
            body: JSON.stringify({
              reason: reason.trim(),
            }),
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

        await wait(
          response.status === 429 && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : attempt * 1000
        );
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
          error: "TMS RTO request failed",
          statusCode: response?.status || 500,
          retryEnabled: true,
        },
        {
          status: response?.status || 500,
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: "RTO request accepted by TMS",
      awb,
      rtoRequested: true,
      source: "TMS Sandbox",
      consentRequired: true,
      retryEnabled: true,
      idempotencyEnabled: true,
    });
  } catch (error) {
    console.error("TMS RTO error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process RTO request",
      },
      { status: 500 }
    );
  }
}
