
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(request: Request) {
  try {
    const apiKey = process.env.TMS_API_KEY;
    const baseUrl = process.env.TMS_BASE_URL;

    if (!apiKey || !baseUrl) {
      return NextResponse.json(
        { success: false, error: "TMS configuration is missing" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || "1");
    const status = searchParams.get("status") || "open";

    if (!Number.isInteger(page) || page < 1) {
      return NextResponse.json(
        { success: false, error: "Invalid page number" },
        { status: 400 }
      );
    }

    if (!["open", "closed"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid NDR status" },
        { status: 400 }
      );
    }

    let response: Response | undefined;

    // Maximum 3 attempts
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await fetch(
          `${baseUrl}/v1/ndr?status=${status}&page=${page}&per_page=50`,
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
          error: "TMS API request failed after retries",
          statusCode: response?.status || 500,
          retryAfter: response?.headers.get("Retry-After") || null,
        },
        { status: response?.status || 500 }
      );
    }

    const result = await response.json();
    const records = Array.isArray(result.data) ? result.data : [];

    const safeRecords = records.map((item: any) => ({
      ndrId: item.ndr_id,
      awb: item.awb,
      brand: item.brand,
      reason: item.reason_code,
      courierRemark: item.courier_remark,
      attemptNo: item.attempt_no,
      attemptedAt: item.attempted_at,
      paymentMode: item.payment_mode,
      codAmount: item.cod_amount,
      preferredLanguage: item.customer?.preferred_language || "unknown",
    }));

    return NextResponse.json({
      success: true,
      source: "TMS Sandbox",
      total: result.total,
      page: result.page,
      perPage: result.per_page,
      nextPage: result.next_page,
      shipments: safeRecords,
      retryEnabled: true,
      privacy: "Customer phone numbers and addresses are excluded.",
    });
  } catch (error) {
    console.error("TMS NDR API error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to connect to TMS after retries" },
      { status: 500 }
    );
  }
}
