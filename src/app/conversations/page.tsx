
"use client";

import { useEffect, useMemo, useState } from "react";

type Conversation = {
  conversationId: string;
  brand: string;
  language: string;
  reason: string;
  turnCount: number;
};

type ApiResponse = {
  success: boolean;
  total: number;
  languageCounts: Record<string, number>;
  conversations: Conversation[];
};

type DetailResponse = {
  success: boolean;
  conversation: {
    conversationId: string;
    brand: string;
    language: string;
    reason: string;
    customerTurns: string[];
  };
};

type ChatMessage = {
  sender: "customer" | "agent" | "human";
  text: string;
};

type ReplyResponse = {
  success: boolean;
  demo: boolean;
  reply: string;
  action: string;
  handover: boolean;
  tmsUpdated: boolean;
  optedOut?: boolean;
  blocked?: boolean;
  messagingAllowed?: boolean;
  error?: string;
};

const languageNames: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  hinglish: "Hinglish",
  ta: "Tamil",
};

export default function ConversationsPage() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("all");
  const [reason, setReason] = useState("all");

  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState("");
  const [awb, setAwb] = useState("");
  const [optedOut, setOptedOut] = useState(false);

  const [chatLoading, setChatLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastAction, setLastAction] = useState("");

  const [humanTakeover, setHumanTakeover] = useState(false);

  useEffect(() => {
    fetch("/api/conversations", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("API request failed");
        return response.json();
      })
      .then((result) => setData(result))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];

    return data.conversations.filter((item) => {
      const matchesSearch =
        item.conversationId.toLowerCase().includes(search.toLowerCase()) ||
        item.brand.toLowerCase().includes(search.toLowerCase());

      const matchesLanguage =
        language === "all" || item.language === language;

      const matchesReason =
        reason === "all" || item.reason === reason;

      return matchesSearch && matchesLanguage && matchesReason;
    });
  }, [data, search, language, reason]);

  const reasons = data
    ? [...new Set(data.conversations.map((item) => item.reason))]
    : [];

  async function openConversation(id: string) {
    setSelectedId(id);
    setMessages([]);
    setChatError("");
    setLastAction("");
    setReply("");
    setAwb("");
    setOptedOut(false);
    setHumanTakeover(false);
    setChatLoading(true);

    try {
      const response = await fetch(
        `/api/conversations/${id}`,
        { cache: "no-store" }
      );

      if (!response.ok) throw new Error("Could not load chat");

      const result: DetailResponse = await response.json();

      const customerMessages: ChatMessage[] =
        result.conversation.customerTurns.map((text) => ({
          sender: "customer",
          text,
        }));

      setMessages(customerMessages);
    } catch {
      setChatError("Unable to load this conversation.");
    } finally {
      setChatLoading(false);
    }
  }

  function toggleHumanTakeover() {
    const nextState = !humanTakeover;

    setHumanTakeover(nextState);
    setLastAction(
      nextState
        ? "Human takeover active. Automated replies are paused."
        : "AI control resumed. Demo assistant can reply again."
    );
  }

  async function sendReply() {
    const text = reply.trim();

    if (!text || !selectedId || isSending) return;

    const selected = data?.conversations.find(
      (item) => item.conversationId === selectedId
    );

    if (!selected) return;

    if (!/^[A-Za-z0-9-]{6,40}$/.test(awb.trim())) {
      setChatError("Enter a valid shipment AWB before sending.");
      return;
    }

    if (optedOut) {
      setChatError("Messaging is blocked for this shipment.");
      return;
    }

    setChatError("");
    setReply("");

    // Human takeover uses local demo messages only.
    if (humanTakeover) {
      setMessages((previous) => [
        ...previous,
        { sender: "human", text },
      ]);

      setLastAction(
        "Manual reply added by operations team. AI remains paused."
      );
      return;
    }

    setIsSending(true);

    setMessages((previous) => [
      ...previous,
      { sender: "customer", text },
    ]);

    try {
      const response = await fetch("/api/reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb: awb.trim(),
          message: text,
          language: selected.language,
          reason: selected.reason,
        }),
      });

      const result: ReplyResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Reply API failed");
      }

      if (
        result.optedOut ||
        result.blocked ||
        result.action === "opt_out" ||
        result.messagingAllowed === false
      ) {
        setOptedOut(true);

        if (result.reply) {
          setMessages((previous) => [
            ...previous,
            { sender: "agent", text: result.reply },
          ]);
        }

        setLastAction(
          "Opt-out active. Further messaging is blocked for this AWB."
        );
        return;
      }

      setMessages((previous) => [
        ...previous,
        { sender: "agent", text: result.reply },
      ]);

      setLastAction(
        `Action: ${result.action} | Human handover: ${
          result.handover ? "Yes" : "No"
        } | TMS updated: ${result.tmsUpdated ? "Yes" : "No"}`
      );
    } catch (error) {
      setChatError(
        error instanceof Error
          ? error.message
          : "Unable to generate reply."
      );
    } finally {
      setIsSending(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-white">
        Loading conversations...
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-slate-950 p-10 text-white">
        Unable to load conversations. Check the API.
      </main>
    );
  }

  const selected = data.conversations.find(
    (item) => item.conversationId === selectedId
  );

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100 md:p-8">
      <div className="mx-auto max-w-7xl">
        <a href="/" className="text-sm text-cyan-400 hover:underline">
          Back to Overview
        </a>

        <div className="mb-6 mt-4">
          <h1 className="text-3xl font-bold">
            Customer Conversations
          </h1>
          <p className="mt-2 text-slate-400">
            NDR conversation operations and reply simulator
          </p>
        </div>

        <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-sm text-slate-400">Total Samples</p>
            <p className="mt-2 text-2xl font-bold">{data.total}</p>
          </div>

          {Object.entries(data.languageCounts).map(([key, count]) => (
            <div
              key={key}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <p className="text-sm text-slate-400">
                {languageNames[key] || key}
              </p>
              <p className="mt-2 text-2xl font-bold">{count}</p>
            </div>
          ))}
        </section>

        <section className="mb-5 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="mb-3 font-semibold">Search and Filters</h2>

          <div className="grid gap-3 md:grid-cols-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ID or brand"
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-500"
            />

            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3"
            >
              <option value="all">All Languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
              <option value="ta">Tamil</option>
            </select>

            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3"
            >
              <option value="all">All NDR Reasons</option>
              {reasons.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <p className="mt-3 text-sm text-slate-400">
            Showing {filtered.length} of {data.total} conversations
          </p>
        </section>

        <section className="grid min-h-[600px] gap-5 lg:grid-cols-[360px_1fr]">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 p-4">
              <h2 className="font-semibold">Conversation Inbox</h2>
              <p className="mt-1 text-xs text-slate-400">
                Select a record to open its chat
              </p>
            </div>

            <div className="max-h-[650px] overflow-y-auto">
              {filtered.map((item) => (
                <button
                  key={item.conversationId}
                  onClick={() => openConversation(item.conversationId)}
                  className={`block w-full border-b border-slate-800 p-4 text-left hover:bg-slate-800 ${
                    selectedId === item.conversationId
                      ? "bg-slate-800 border-l-4 border-l-cyan-400"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-cyan-400">
                      {item.conversationId}
                    </span>
                    <span className="text-xs text-slate-400">
                      {languageNames[item.language] || item.language}
                    </span>
                  </div>

                  <p className="mt-2 text-sm">{item.brand}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {item.reason.replaceAll("_", " ")}
                  </p>
                </button>
              ))}

              {filtered.length === 0 && (
                <p className="p-5 text-center text-slate-400">
                  No conversations found.
                </p>
              )}
            </div>
          </div>

          <div className="flex min-h-[600px] flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            {selected ? (
              <>
                <div className="border-b border-slate-800 p-5">
                  <h2 className="text-lg font-bold">
                    {selected.conversationId}
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    {selected.brand} | {languageNames[selected.language]} |{" "}
                    {selected.reason.replaceAll("_", " ")}
                  </p>

                  <div className="mt-4">
                    <label className="mb-2 block text-sm text-slate-300">
                      Shipment AWB
                    </label>

                    <input
                      value={awb}
                      onChange={(event) => setAwb(event.target.value)}
                      placeholder="Enter shipment AWB"
                      disabled={optedOut || isSending || chatLoading}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-500 disabled:opacity-50"
                    />

                    {optedOut && (
                      <p className="mt-2 text-xs text-red-400">
                        Messaging is blocked for this shipment.
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                      Demo Simulator - Not a live customer chat
                    </span>

                    {humanTakeover ? (
                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                        Human Controlled
                      </span>
                    ) : (
                      <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-400">
                        AI Controlled
                      </span>
                    )}
                  </div>

                  <button
                    onClick={toggleHumanTakeover}
                    disabled={isSending || chatLoading}
                    className={`mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                      humanTakeover
                        ? "bg-cyan-700 hover:bg-cyan-600"
                        : "bg-emerald-700 hover:bg-emerald-600"
                    }`}
                  >
                    {humanTakeover ? "Resume AI" : "Take Over"}
                  </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {chatLoading && (
                    <p className="text-sm text-slate-400">
                      Loading conversation...
                    </p>
                  )}

                  {chatError && (
                    <p className="text-sm text-red-400">{chatError}</p>
                  )}

                  {!chatLoading && messages.length === 0 && !chatError && (
                    <p className="text-sm text-slate-400">
                      No customer messages in this sample.
                    </p>
                  )}

                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex ${
                        message.sender === "customer"
                          ? "justify-start"
                          : "justify-end"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                          message.sender === "customer"
                            ? "bg-slate-800 text-slate-100"
                            : message.sender === "human"
                              ? "bg-emerald-700 text-white"
                              : "bg-cyan-700 text-white"
                        }`}
                      >
                        <p className="mb-1 text-xs opacity-70">
                          {message.sender === "customer"
                            ? "Customer"
                            : message.sender === "human"
                              ? "Operations Team - Human"
                              : "Rescue Assistant - Demo"}
                        </p>
                        {message.text}
                      </div>
                    </div>
                  ))}

                  {lastAction && (
                    <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-slate-300">
                      {lastAction}
                    </div>
                  )}

                  {isSending && (
                    <p className="text-sm text-cyan-400">
                      Rescue Assistant is preparing a reply...
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-800 p-4">
                  <div className="flex gap-2">
                    <input
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !isSending) {
                          sendReply();
                        }
                      }}
                      placeholder={
                        humanTakeover
                          ? "Type an operations team reply..."
                          : "Type a customer message..."
                      }
                      disabled={optedOut || isSending || chatLoading}
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-cyan-500 disabled:opacity-50"
                    />

                    <button
                      onClick={sendReply}
                      disabled={
                        !reply.trim() ||
                        optedOut ||
                        isSending ||
                        chatLoading
                      }
                      className="rounded-lg bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isSending ? "Sending..." : "Send"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    {humanTakeover
                      ? "Human takeover active. Manual replies are local demo messages; AI is paused."
                      : "Backend demo reply engine connected. No live customer message or TMS action is performed."}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <h2 className="text-xl font-semibold">
                  Select a Conversation
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Choose any conversation from the inbox to view its sample messages.
                </p>
              </div>
            )}
          </div>
        </section>

        <p className="mt-6 text-sm text-slate-500">
          Dellivery NDR Rescue - Conversation Operations
        </p>
      </div>
    </main>
  );
}
