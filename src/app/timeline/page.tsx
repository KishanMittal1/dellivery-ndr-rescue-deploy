"use client";

import { useEffect, useState } from "react";

type Shipment = {
  awb: string;
  brand: string;
  reason: string;
  codAmount: number | null;
  paymentMode: string;
  attemptNo: number | null;
  attemptedAt: string | null;
};

const steps = [
  {
    title: "NDR Event Received",
    description: "Delivery failure recorded in the shipment dataset.",
    status: "completed",
  },
  {
    title: "Customer Contact",
    description: "Customer conversation sample loaded in the operations console.",
    status: "completed",
  },
  {
    title: "Customer Response",
    description: "Customer response is available in the demo conversation.",
    status: "completed",
  },
  {
    title: "Rescue Action",
    description: "Agent suggests the next action based on the delivery issue.",
    status: "pending",
  },
  {
    title: "TMS Write-back",
    description: "Live TMS integration is not connected yet.",
    status: "pending",
  },
];

export default function TimelinePage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedAwb, setSelectedAwb] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadShipments() {
      try {
        const response = await fetch("/api/shipments", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load shipment data");
        }

        const data = await response.json();

        setShipments(data.shipments || []);

        if (data.shipments?.length) {
          setSelectedAwb(data.shipments[0].awb);
        }
      } catch {
        setError("Shipment data could not be loaded.");
      } finally {
        setLoading(false);
      }
    }

    loadShipments();
  }, []);

  const selectedShipment = shipments.find(
    (shipment) => shipment.awb === selectedAwb
  );

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-5xl">
        <a
          href="/"
          className="text-sm text-blue-400 hover:text-blue-300"
        >
          Back to Overview
        </a>

        <div className="mb-8 mt-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Operations Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Rescue Timeline
          </h1>
          <p className="mt-2 text-slate-400">
            Track shipment events and rescue progress in one place.
          </p>
        </div>

        {loading && (
          <p className="text-slate-400">Loading shipment data...</p>
        )}

        {error && (
          <p className="rounded-lg bg-red-950 p-4 text-red-300">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <section className="mb-6 rounded-xl border border-slate-800 bg-slate-900 p-5">
              <label className="mb-2 block text-sm text-slate-400">
                Select Shipment
              </label>

              <select
                value={selectedAwb}
                onChange={(event) => setSelectedAwb(event.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              >
                {shipments.map((shipment) => (
                  <option key={shipment.awb} value={shipment.awb}>
                    {shipment.awb} - {shipment.brand}
                  </option>
                ))}
              </select>
            </section>

            {selectedShipment && (
              <>
                <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-sm text-slate-400">AWB Number</p>
                    <p className="mt-2 font-semibold">
                      {selectedShipment.awb}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-sm text-slate-400">Brand</p>
                    <p className="mt-2 font-semibold">
                      {selectedShipment.brand}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-sm text-slate-400">NDR Reason</p>
                    <p className="mt-2 font-semibold">
                      {selectedShipment.reason.replaceAll("_", " ")}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                    <p className="text-sm text-slate-400">Attempt Number</p>
                    <p className="mt-2 font-semibold">
                      {selectedShipment.attemptNo ?? "N/A"}
                    </p>
                  </div>
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                  <h2 className="mb-6 text-xl font-semibold">
                    Shipment Activity
                  </h2>

                  <div className="space-y-7">
                    {steps.map((step, index) => (
                      <div key={step.title} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold ${
                              step.status === "completed"
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-700 text-slate-300"
                            }`}
                          >
                            {step.status === "completed" ? "✓" : index + 1}
                          </div>

                          {index !== steps.length - 1 && (
                            <div className="mt-2 h-10 w-0.5 bg-slate-700" />
                          )}
                        </div>

                        <div className="pb-2">
                          <h3 className="font-semibold">{step.title}</h3>
                          <p className="mt-1 text-sm text-slate-400">
                            {step.description}
                          </p>
                          <span
                            className={`mt-2 inline-block text-xs font-semibold ${
                              step.status === "completed"
                                ? "text-emerald-400"
                                : "text-amber-400"
                            }`}
                          >
                            {step.status === "completed"
                              ? "DEMO EVENT"
                              : "NOT CONNECTED"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <p className="mt-5 text-xs text-slate-500">
                  Demo timeline: these stages are illustrative and are not
                  live courier events or confirmed TMS updates.
                </p>
              </>
            )}

            {!selectedShipment && (
              <p className="text-slate-400">No shipment records found.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}