
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type NDR = {
  ndrId: string;
  awb: string;
  brand: string;
  reason: string;
  courierRemark: string;
  attemptNo: number | null;
  attemptedAt: string | null;
  paymentMode: string;
  codAmount: number | null;
};

type ApiResponse = {
  success: boolean;
  total: number;
  page: number;
  perPage: number;
  nextPage: number | null;
  shipments?: NDR[];
  ndrs?: NDR[];
  privacy?: string;
  retryEnabled?: boolean;
  error?: string;
};

export default function TMSFeedPage() {
  const [records, setRecords] = useState<NDR[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPage(pageNumber: number) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/tms/ndr?page=${pageNumber}&status=open`,
        { cache: "no-store" }
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load TMS records");
      }

      const list = result.ndrs || result.shipments || [];

      setRecords(list);
      setTotal(result.total || 0);
      setPage(result.page || pageNumber);
      setNextPage(result.nextPage ?? null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPage(1);
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">
              Dellivery / Operations
            </p>
            <h1 className="mt-1 text-3xl font-bold">
              TMS Live NDR Feed
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              NDR records fetched from the TMS Sandbox API.
            </p>
          </div>

          <span className="rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-700">
            TMS CONNECTED
          </span>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Total TMS NDRs</p>
            <p className="mt-2 text-3xl font-bold">{total}</p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Current page</p>
            <p className="mt-2 text-3xl font-bold">{page}</p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">Records loaded</p>
            <p className="mt-2 text-3xl font-bold">{records.length}</p>
          </div>
        </div>

        {loading && (
          <div className="rounded-xl border bg-white p-8 text-indigo-700">
            Loading TMS records...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-700">{error}</p>
            <button
              onClick={() => loadPage(page)}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-hidden rounded-xl border bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
              <div>
                <h2 className="font-bold">NDR Shipment Records</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Customer phone numbers and addresses are not displayed.
                </p>
              </div>

              <button
                onClick={() => loadPage(page)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-4">AWB</th>
                    <th className="p-4">Brand</th>
                    <th className="p-4">NDR Reason</th>
                    <th className="p-4">Courier Remark</th>
                    <th className="p-4">Attempt</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">COD</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {records.map((item) => (
                    <tr
                      key={item.ndrId || item.awb}
                      className="hover:bg-indigo-50/40"
                    >
                      <td className="p-4">
                        <Link
                          href={`/shipments/${encodeURIComponent(item.awb)}`}
                          className="font-semibold text-indigo-600 underline decoration-indigo-200 underline-offset-4 hover:text-indigo-800"
                        >
                          {item.awb}
                        </Link>
                      </td>

                      <td className="p-4">{item.brand}</td>
                      <td className="p-4">{item.reason}</td>
                      <td className="max-w-xs p-4 text-slate-600">
                        {item.courierRemark || "N/A"}
                      </td>
                      <td className="p-4">{item.attemptNo ?? "N/A"}</td>
                      <td className="p-4">{item.paymentMode || "N/A"}</td>
                      <td className="p-4">
                        {item.codAmount !== null
                          ? `Rs. ${item.codAmount}`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}

                  {records.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        No NDR records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t p-4">
              <button
                disabled={page <= 1}
                onClick={() => loadPage(page - 1)}
                className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-500">
                Page {page}
              </span>

              <button
                disabled={nextPage === null}
                onClick={() => loadPage(nextPage!)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                Next Page
              </button>
            </div>
          </div>
        )}

        <p className="mt-5 text-xs text-slate-400">
          TMS data is retrieved through the server-side API. Private customer
          contact and address details are excluded.
        </p>
      </div>
    </main>
  );
}
