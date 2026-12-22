
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "data",
      "sample_conversations.jsonl"
    );

    const file = await readFile(filePath, "utf8");

    const conversations = file
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line));

    const safeConversations = conversations.map((item) => ({
      conversationId: item.conversation_id || "N/A",
      brand: item.brand || "Unknown",
      language: item.language || "Unknown",
      reason: item.reason_code || "UNKNOWN",
      turnCount: Array.isArray(item.customer_turns)
        ? item.customer_turns.length
        : 0,
    }));

    const languageCounts: Record<string, number> = {};

    for (const item of safeConversations) {
      languageCounts[item.language] =
        (languageCounts[item.language] || 0) + 1;
    }

    return NextResponse.json({
      success: true,
      total: safeConversations.length,
      languageCounts,
      conversations: safeConversations,
    });
  } catch (error) {
    console.error("Conversation API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load conversation data",
      },
      { status: 500 }
    );
  }
}
