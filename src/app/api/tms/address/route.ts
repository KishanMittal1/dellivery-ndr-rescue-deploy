
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tmsRequest(
  url: string,
  apiKey: string,
  method: string,
  body?: object,
  idempotencyKey?: string
) {
  let response: Response | undefined;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...(idempotencyKey
            ? { "Idempotency-Key": idempotencyKey }
            : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });

      const retryable =
        response.status === 429 ||
        [500, 502, 503, 504].includes(response.status);

      if (!retryable || attempt === 3) break;

      const retryAfter = Number(
        response.headers.get("Retry-After") || "0"
      );

      await wait(
        response.status === 429 && retryAfter > 0
          ? Math.min(retryAfter * 1000, 10000)
          : attempt * 1000
      );
    } catch (error) {
      if (attempt === 3) throw error;
      await wait(attempt * 1000);
    }
  }

  return response;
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

    const {
      awb,
      line1,
      landmark,
      city,
      pincode,
      customerConsent,
    } = body;

    if (customerConsent !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "Customer consent is required before updating the address",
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
      typeof line1 !== "string" ||
      !line1.trim() ||
      line1.trim().length > 200 ||
      typeof city !== "string" ||
      !city.trim() ||
      city.trim().length > 100 ||
      typeof pincode !== "string" ||
      !/^\d{6}$/.test(pincode)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Valid address, city and 6-digit pincode are required",
        },
        { status: 400 }
      );
    }

    if (
      landmark !== undefined &&
      (typeof landmark !== "string" || landmark.length > 150)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid landmark" },
        { status: 400 }
      );
    }

    const pinResponse = await tmsRequest(
      `${baseUrl}/v1/pincodes/${pincode}`,
      apiKey,
      "GET"
    );

    if (!pinResponse || !pinResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "Pincode serviceability check failed",
          statusCode: pinResponse?.status || 500,
        },
        { status: pinResponse?.status || 500 }
      );
    }

    const pinResult = await pinResponse.json();

    if (pinResult.serviceable !== true) {
      return NextResponse.json(
        {
          success: false,
          error: "This pincode is not serviceable",
          addressUpdated: false,
        },
        { status: 400 }
      );
    }

    const idempotencyKey = `${awb}-address-${pincode}`;

    const updateResponse = await tmsRequest(
      `${baseUrl}/v1/shipments/${encodeURIComponent(awb)}/address`,
      apiKey,
      "POST",
      {
        line1: line1.trim(),
        landmark: (landmark || "").trim(),
        city: city.trim(),
        pincode,
      },
      idempotencyKey
    );

    if (!updateResponse || !updateResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "TMS address update failed",
          statusCode: updateResponse?.status || 500,
        },
        { status: updateResponse?.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Address update accepted by TMS",
      awb,
      pincodeServiceable: true,
      addressUpdated: true,
      consentRequired: true,
      retryEnabled: true,
      idempotencyEnabled: true,
      privacy: "Address details are not returned in the response.",
    });
  } catch (error) {
    console.error("TMS address update error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process address update",
      },
      { status: 500 }
    );
  }
}
