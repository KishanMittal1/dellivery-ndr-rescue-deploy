
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Shipment = {
  awb: string;
  brand: string;
  reason: string;
  codAmount: number | null;
  paymentMode: string;
  attemptNo: number | null;
  attemptedAt: string | null;
};

type ApiResponse = {
  success: boolean;
  total: number;
  reasonCounts: Record<string, number>;
  shipments: Shipment[];
};

const reasons = [
  { code: "CUSTOMER_NOT_REACHABLE", label: "Customer not reachable" },
  { code: "ADDRESS_ISSUE", label: "Address issue" },
  { code: "FUTURE_DELIVERY_REQUESTED", label: "Future delivery requested" },
  { code: "CUSTOMER_REFUSED", label: "Customer refused" },
  { code: "COD_NOT_READY", label: "COD not ready" },
];

const navigation = [
  { label: "Overview", href: "/" },
  { label: "NDR Shipments", href: "/" },
  { label: "Conversations", href: "/conversations" },
  { label: "Rescue Timeline", href: "/timeline" },
  { label: "Analytics", href: "/analytics" },
  { label: "TMS Live Feed", href: "/tms-feed" },
];

function formatReason(reason: string) {
  return reasons.find((item) => item.code === reason)?.label || reason;
}

export default function Home() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  async function loadShipments() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/shipments", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load shipment data");
      }

      const result: ApiResponse = await response.json();

      if (!result.success) {
        throw new Error("Shipment API returned an error");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShipments();
  }, []);

  const filteredShipments = useMemo(() => {
    if (!data) return [];

    return data.shipments.filter((shipment) => {
      const matchesFilter =
        filter === "All" || shipment.reason === filter;

      const query = search.toLowerCase();

      const matchesSearch =
        shipment.awb.toLowerCase().includes(query) ||
        shipment.brand.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [data, filter, search]);

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-slate-800 md:flex">
      <aside className="w-full border-r border-slate-200 bg-white md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl font-bold text-white">
            D
          </div>

          <div>
            <h1 className="text-lg font-bold">dellivery</h1>
            <p className="text-xs text-slate-500">
              NDR Rescue Platform
            </p>
          </div>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-4 md:flex-col">
          <p className="hidden px-3 pb-2 text-xs font-semibold uppercase text-slate-400 md:block">
            Workspace
          </p>

          {navigation.map((item, index) => (
            <Link
              key={item.label}
              href={item.href}
              className={`shrink-0 rounded-lg px-3 py-3 text-left text-sm font-medium ${
                index === 0
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-slate-100 p-5 md:block">
          <div className="rounded-xl bg-indigo-50 p-4">
            <p className="text-sm font-semibold text-indigo-900">
              Rescue Assistant
            </p>

            <p className="mt-1 text-xs leading-5 text-indigo-700">
              Delivery recovery operations workspace.
            </p>

            <p className="mt-3 text-xs font-medium text-emerald-700">
              Dataset API connected
            </p>

            <p className="mt-1 text-xs font-medium text-emerald-700">
              TMS Sandbox API connected
            </p>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold">
              Operations Team
            </p>
            <p className="text-xs text-slate-500">
              Administrator
            </p>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-4 sm:p-7 md:ml-64">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Workspace / Overview
            </p>

            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              Operations Dashboard
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Monitor failed deliveries and shipment recovery.
            </p>
          </div>

          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            REAL DATASET
          </span>
        </header>

        {loading && (
          <div className="mb-6 rounded-xl border bg-white p-6 text-sm text-indigo-700">
            Loading shipment data...
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-5">
            <p className="font-semibold text-rose-700">
              Unable to load shipments
            </p>

            <p className="mt-1 text-sm text-rose-600">
              {error}
            </p>

            <button
              onClick={loadShipments}
              className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        )}

        {data && (
          <>
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Total NDR shipments",
                  value: data.total,
                  color: "text-indigo-600",
                },
                {
                  label: "Customer not reachable",
                  value:
                    data.reasonCounts.CUSTOMER_NOT_REACHABLE || 0,
                  color: "text-amber-600",
                },
                {
                  label: "Address issues",
                  value: data.reasonCounts.ADDRESS_ISSUE || 0,
                  color: "text-rose-600",
                },
                {
                  label: "Future delivery requests",
                  value:
                    data.reasonCounts.FUTURE_DELIVERY_REQUESTED || 0,
                  color: "text-blue-600",
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <p className={`mt-4 text-3xl font-bold ${card.color}`}>
                    {card.value.toLocaleString("en-IN")}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Actual pilot dataset
                  </p>
                </div>
              ))}
            </div>

            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold">
                NDR reason breakdown
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Distribution across all {data.total} shipments.
              </p>

              <div className="mt-5 space-y-5">
                {reasons.map((item) => {
                  const count = data.reasonCounts[item.code] || 0;
                  const percentage =
                    data.total > 0
                      ? (count / data.total) * 100
                      : 0;

                  return (
                    <div key={item.code}>
                      <div className="mb-2 flex justify-between gap-2 text-sm">
                        <span className="font-medium">
                          {item.label}
                        </span>

                        <span className="font-semibold">
                          {count.toLocaleString("en-IN")} (
                          {percentage.toFixed(1)}%)
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold">
                Conversation activity
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Sample conversation engine is available in the
                Conversations workspace. Live customer messaging is
                not connected yet.
              </p>

              <Link
                href="/conversations"
                className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Open Conversations
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
                <div>
                  <h3 className="font-bold">
                    NDR shipment queue
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Actual shipment records from the pilot dataset.
                  </p>
                </div>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search AWB or brand..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 sm:w-64"
                />
              </div>

              <div className="flex flex-wrap gap-2 px-5 py-4">
                <button
                  onClick={() => setFilter("All")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    filter === "All"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  All
                </button>

                {reasons.map((item) => (
                  <button
                    key={item.code}
                    onClick={() => setFilter(item.code)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                      filter === item.code
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">AWB / Brand</th>
                      <th className="px-5 py-3">NDR reason</th>
                      <th className="px-5 py-3">COD amount</th>
                      <th className="px-5 py-3">Payment</th>
                      <th className="px-5 py-3">Attempt</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredShipments.map((shipment) => (
                      <tr
                        key={shipment.awb}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {shipment.awb}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {shipment.brand}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatReason(shipment.reason)}
                        </td>

                        <td className="px-5 py-4 font-medium">
                          {shipment.codAmount !== null
                            ? `Rs. ${shipment.codAmount.toLocaleString("en-IN")}`
                            : "N/A"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {shipment.paymentMode}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {shipment.attemptNo ?? "N/A"}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            NDR received
                          </span>
                        </td>
                      </tr>
                    ))}

                    {filteredShipments.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-slate-500"
                        >
                          No shipments found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
                Showing {filteredShipments.length} filtered records
                from {data.shipments.length} loaded records.
                API currently returns first 50 shipments.
              </div>
            </div>
          </>
        )}

        <footer className="mt-6 pb-4 text-center text-xs text-slate-400">
          Dellivery NDR Rescue - Operations Workspace
        </footer>
      </section>
    </main>
  );
}
