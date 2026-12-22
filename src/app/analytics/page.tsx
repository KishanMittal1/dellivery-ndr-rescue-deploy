"use client";

import { useEffect, useState } from "react";

type AnalyticsData = {
  total: number;
  reasonCounts: Record<string, number>;
};

type ConversationData = {
  total: number;
  languageCounts: Record<string, number>;
};

export default function AnalyticsPage() {
  const [shipmentData, setShipmentData] = useState<AnalyticsData | null>(null);
  const [conversationData, setConversationData] = useState<ConversationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const [shipmentResponse, conversationResponse] = await Promise.all([
          fetch("/api/shipments", { cache: "no-store" }),
          fetch("/api/conversations", { cache: "no-store" }),
        ]);

        if (!shipmentResponse.ok || !conversationResponse.ok) {
          throw new Error("Analytics data could not be loaded");
        }

        const shipmentResult = await shipmentResponse.json();
        const conversationResult = await conversationResponse.json();

        setShipmentData(shipmentResult);
        setConversationData(conversationResult);
      } catch {
        setError("Unable to load analytics. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  const reasonEntries = Object.entries(shipmentData?.reasonCounts || {});
  const languageEntries = Object.entries(conversationData?.languageCounts || {});

  const maxReason = Math.max(...reasonEntries.map((item) => item[1]), 1);
  const maxLanguage = Math.max(...languageEntries.map((item) => item[1]), 1);

  const languageNames: Record<string, string> = {
    en: "English",
    hi: "Hindi",
    hinglish: "Hinglish",
    ta: "Tamil",
  };

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="text-sm text-blue-400 hover:text-blue-300">
          Back to Overview
        </a>

        <div className="mb-8 mt-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Operations Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold">Analytics Dashboard</h1>
          <p className="mt-2 text-slate-400">
            Understand NDR trends and customer conversation data.
          </p>
        </div>

        {loading && (
          <p className="text-slate-400">Loading analytics data...</p>
        )}

        {error && (
          <p className="rounded-xl bg-red-950 p-4 text-red-300">{error}</p>
        )}

        {!loading && !error && shipmentData && conversationData && (
          <>
            <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Total NDR Shipments</p>
                <h2 className="mt-3 text-3xl font-bold">
                  {shipmentData.total.toLocaleString("en-IN")}
                </h2>
                <p className="mt-2 text-xs text-emerald-400">Dataset records</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Sample Conversations</p>
                <h2 className="mt-3 text-3xl font-bold">
                  {conversationData.total}
                </h2>
                <p className="mt-2 text-xs text-emerald-400">Available samples</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Languages</p>
                <h2 className="mt-3 text-3xl font-bold">
                  {languageEntries.length}
                </h2>
                <p className="mt-2 text-xs text-slate-400">
                  Supported sample languages
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Confirmed Rescues</p>
                <h2 className="mt-3 text-3xl font-bold">Not measured</h2>
                <p className="mt-2 text-xs text-amber-400">
                  Live TMS not connected
                </p>
              </div>
            </section>

            <section className="mb-6 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold">
                  NDR Reason Breakdown
                </h2>
                <p className="mb-6 text-sm text-slate-400">
                  Distribution of shipment failure reasons.
                </p>

                <div className="space-y-5">
                  {reasonEntries.map(([reason, count]) => (
                    <div key={reason}>
                      <div className="mb-2 flex justify-between gap-3 text-sm">
                        <span className="text-slate-300">
                          {reason.replaceAll("_", " ")}
                        </span>
                        <span className="font-semibold">{count}</span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${(count / maxReason) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold">
                  Conversation Languages
                </h2>
                <p className="mb-6 text-sm text-slate-400">
                  Language distribution across sample conversations.
                </p>

                <div className="space-y-5">
                  {languageEntries.map(([language, count]) => (
                    <div key={language}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-300">
                          {languageNames[language] || language}
                        </span>
                        <span className="font-semibold">{count}</span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${(count / maxLanguage) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-semibold">Business Impact</h2>
              <p className="mt-2 text-sm text-slate-400">
                Operational targets and current measurement status.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">RTO Cost per Shipment</p>
                  <p className="mt-2 text-xl font-bold">Rs. 150 - 200</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Cost estimate from project brief
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">Re-attempt Success Target</p>
                  <p className="mt-2 text-xl font-bold">Above 70%</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Four-week pilot target
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950 p-4">
                  <p className="text-sm text-slate-400">Cost per Rescued Shipment</p>
                  <p className="mt-2 text-xl font-bold">Below Rs. 10</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Operations target
                  </p>
                </div>
              </div>

              <p className="mt-5 text-xs text-slate-500">
                Targets are not achieved results. Actual savings and rescue
                rates require confirmed delivery outcomes and TMS integration.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}