
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getISTDate() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json(
        { success: false, error: "TMS configuration is missing" },
        { status: 500 }
      );
    }

    const body = await request.json();

    const { awb, date, slot, note, customerConsent } = body;

    // Explicit customer consent is mandatory.
    if (customerConsent !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "Customer consent is required before scheduling a reattempt",
        },
        { status: 400 }
      );
    }

    if (
      typeof awb !== "string" ||
      !/^[a-zA-Z0-9-]{5,40}$/.test(awb)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid AWB number" },
        { status: 400 }
      );
    }

    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return NextResponse.json(
        { success: false, error: "Date must be YYYY-MM-DD" },
        { status: 400 }
      );
    }

    const selectedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate.toISOString().slice(0, 10) !== date
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid calendar date" },
        { status: 400 }
      );
    }

    const today = getISTDate();

    const maxDate = new Date(
      Date.parse(`${today}T00:00:00.000Z`) + 3 * 86400000
    )
      .toISOString()
      .slice(0, 10);

    if (date < today || date > maxDate) {
      return NextResponse.json(
        {
          success: false,
          error: "Choose today or a date within 3 days",
        },
        { status: 400 }
      );
    }

    if (selectedDate.getUTCDay() === 0) {
      return NextResponse.json(
        { success: false, error: "Sunday reattempt is not allowed" },
        { status: 400 }
      );
    }

    if (!["morning", "afternoon", "evening"].includes(slot)) {
      return NextResponse.json(
        { success: false, error: "Invalid delivery slot" },
        { status: 400 }
      );
    }

    const safeNote =
      typeof note === "string"
        ? note.slice(0, 200)
        : "Customer confirmed delivery reattempt";

    const idempotencyKey = `${awb}-${date}-${slot}`;

    let response: Response | undefined;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}/reattempt`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "Idempotency-Key": idempotencyKey,
            },
            body: JSON.stringify({
              date,
              slot,
              note: safeNote,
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

        const delay =
          response.status === 429 && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : attempt * 1000;

        await wait(delay);
      } catch (error) {
        if (attempt === 3) throw error;
        await wait(attempt * 1000);
      }
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS reattempt request failed",
          statusCode: response?.status || 500,
        },
        { status: response?.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Reattempt request accepted by TMS",
      awb,
      date,
      slot,
      source: "TMS Sandbox",
      retryEnabled: true,
      idempotencyEnabled: true,
      consentRequired: true,
    });
  } catch (error) {
    console.error("TMS reattempt error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process reattempt request",
      },
      { status: 500 }
    );
  }
}
