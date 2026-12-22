import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

type ConversationRecord = {
  conversation_id: string;
  reason_code: string;
  language: string;
  brand: string;
  customer_turns: string[];
};

function maskPersonalData(message: string): string {
  // Hide the complete message if it contains address-related details.
  const addressPattern =
    /\b(address|flat|apartment|sector|street|road|landmark|pincode|pin code)\b/i;

  if (addressPattern.test(message)) {
    return "[Address details withheld for privacy]";
  }

  let safeMessage = message;

  // Mask Indian mobile numbers.
  safeMessage = safeMessage.replace(
    /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/g,
    "[PHONE REDACTED]"
  );

  // Mask email addresses.
  safeMessage = safeMessage.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    "[EMAIL REDACTED]"
  );

  // Mask six-digit PIN codes.
  safeMessage = safeMessage.replace(
    /\b\d{6}\b/g,
    "[PIN REDACTED]"
  );

  return safeMessage;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!/^CONV\d{3}$/.test(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    const filePath = path.join(
      process.cwd(),
      "data",
      "sample_conversations.jsonl"
    );

    const file = await readFile(filePath, "utf8");

    const conversations = file
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line) as ConversationRecord);

    const conversation = conversations.find(
      (item) => item.conversation_id === id
    );

    if (!conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found" },
        { status: 404 }
      );
    }

    const safeTurns = Array.isArray(conversation.customer_turns)
      ? conversation.customer_turns.map((turn) =>
          maskPersonalData(String(turn))
        )
      : [];

    return NextResponse.json({
      success: true,
      conversation: {
        conversationId: conversation.conversation_id,
        brand: conversation.brand,
        language: conversation.language,
        reason: conversation.reason_code,
        customerTurns: safeTurns,
      },
    });
  } catch (error) {
    console.error("Conversation detail API error:", error);

    return NextResponse.json(
      { success: false, error: "Unable to load conversation" },
      { status: 500 }
    );
  }
}