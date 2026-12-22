
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type TimelineEvent = {
  status: string | null;
  timestamp: string | null;
  detail: string | null;
};

type Shipment = {
  awb: string;
  status: string | null;
  brand: string | null;
  paymentMode: string | null;
  codAmount: number | null;
  timeline: TimelineEvent[];
};

type ApiResponse = {
  success: boolean;
  source?: string;
  shipment?: Shipment;
  error?: string;
};

export default function ShipmentDetailPage() {
  const params = useParams<{ awb: string }>();
  const awb = params.awb;

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Reattempt states
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("morning");
  const [customerConsent, setCustomerConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // Address states
  const [addressLine1, setAddressLine1] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [addressConsent, setAddressConsent] = useState(false);
  const [addressSubmitting, setAddressSubmitting] = useState(false);
  const [addressMessage, setAddressMessage] = useState("");
  const [addressError, setAddressError] = useState("");

  // Prepaid states
  const [prepaidConsent, setPrepaidConsent] = useState(false);
  const [prepaidSubmitting, setPrepaidSubmitting] = useState(false);
  const [prepaidMessage, setPrepaidMessage] = useState("");
  const [prepaidError, setPrepaidError] = useState("");

  // RTO states
  const [rtoReason, setRtoReason] = useState("");
  const [rtoConsent, setRtoConsent] = useState(false);
  const [rtoSubmitting, setRtoSubmitting] = useState(false);
  const [rtoMessage, setRtoMessage] = useState("");
  const [rtoError, setRtoError] = useState("");

  async function loadShipment() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/tms/shipments/${encodeURIComponent(awb)}`,
        { cache: "no-store" }
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success || !result.shipment) {
        throw new Error(result.error || "Unable to load shipment");
      }

      setShipment(result.shipment);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (awb) loadShipment();
  }, [awb]);

  function formatDate(value: string | null) {
    if (!value) return "Time unavailable";

    const dateValue = new Date(value);

    if (Number.isNaN(dateValue.getTime())) return value;

    return dateValue.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function getISTToday() {
    const now = new Date();
    const ist = new Date(
      now.getTime() + now.getTimezoneOffset() * 60000 + 330 * 60000
    );
    return ist.toISOString().slice(0, 10);
  }

  const today = getISTToday();

  const maxDate = new Date(
    Date.parse(`${today}T00:00:00.000Z`) + 3 * 86400000
  )
    .toISOString()
    .slice(0, 10);

  // Reattempt submission
  async function submitReattempt(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");

    if (!customerConsent) {
      setActionError("Customer consent is required.");
      return;
    }

    if (!date) {
      setActionError("Please select a delivery date.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/tms/reattempt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb,
          date,
          slot,
          customerConsent: true,
          note: "Customer confirmed delivery reattempt through rescue console",
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Reattempt request failed");
      }

      setActionMessage(
        `TMS accepted the reattempt request for ${date}, ${slot}.`
      );
      setCustomerConsent(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Address update submission
  async function submitAddress(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setAddressMessage("");
    setAddressError("");

    if (!addressConsent) {
      setAddressError("Customer consent is required.");
      return;
    }

    if (
      !addressLine1.trim() ||
      !city.trim() ||
      !/^\d{6}$/.test(pincode.trim())
    ) {
      setAddressError(
        "Enter a valid address, city and 6-digit pincode."
      );
      return;
    }

    setAddressSubmitting(true);

    try {
      const response = await fetch("/api/tms/address", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb,
          line1: addressLine1.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          customerConsent: true,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Address update request failed"
        );
      }

      setAddressMessage(
        result.message ||
          "Address update request was accepted by TMS."
      );

      setAddressConsent(false);
      setAddressLine1("");
      setLandmark("");
      setCity("");
      setPincode("");
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setAddressSubmitting(false);
    }
  }

  // COD to prepaid submission
  async function submitPrepaid() {
    setPrepaidMessage("");
    setPrepaidError("");

    if (!prepaidConsent) {
      setPrepaidError("Customer consent is required.");
      return;
    }

    if (shipment?.paymentMode?.toLowerCase() !== "cod") {
      setPrepaidError("This shipment is not in COD mode.");
      return;
    }

    setPrepaidSubmitting(true);

    try {
      const response = await fetch("/api/tms/prepaid", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb,
          customerConsent: true,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Prepaid conversion failed"
        );
      }

      setPrepaidMessage(
        result.message ||
          "TMS accepted the prepaid conversion request."
      );

      setPrepaidConsent(false);
      await loadShipment();
    } catch (err) {
      setPrepaidError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setPrepaidSubmitting(false);
    }
  }

  // RTO submission
  async function submitRTO(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setRtoMessage("");
    setRtoError("");

    if (!rtoConsent) {
      setRtoError("Customer confirmation is required before RTO.");
      return;
    }

    if (!rtoReason.trim()) {
      setRtoError("Please enter an RTO reason.");
      return;
    }

    setRtoSubmitting(true);

    try {
      const response = await fetch("/api/tms/rto", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb,
          reason: rtoReason.trim(),
          customerConsent: true,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "RTO request failed");
      }

      setRtoMessage(
        result.message || "RTO request accepted by TMS."
      );

      setRtoConsent(false);
      setRtoReason("");
      await loadShipment();
    } catch (err) {
      setRtoError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setRtoSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/tms-feed"
          className="text-sm font-semibold text-indigo-600 hover:underline"
        >
          Back to TMS Live Feed
        </Link>

        <header className="mb-8 mt-5">
          <p className="text-sm text-slate-500">
            Dellivery / Operations / Shipment Detail
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Shipment Details
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Live shipment information retrieved from TMS Sandbox.
          </p>
        </header>

        {loading && (
          <div className="rounded-xl border bg-white p-8 text-indigo-600">
            Loading shipment details...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5">
            <p className="font-semibold text-rose-700">{error}</p>
            <button
              onClick={loadShipment}
              className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm text-white"
            >
              Retry
            </button>
          </div>
        )}

        {shipment && (
          <>
            {/* Shipment information */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border bg-white p-5">
                <p className="text-xs text-slate-500">AWB Number</p>
                <p className="mt-2 break-all font-bold">{shipment.awb}</p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-xs text-slate-500">Brand</p>
                <p className="mt-2 font-bold">
                  {shipment.brand || "N/A"}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-xs text-slate-500">Shipment Status</p>
                <p className="mt-2 font-bold text-amber-600">
                  {shipment.status || "N/A"}
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5">
                <p className="text-xs text-slate-500">COD Amount</p>
                <p className="mt-2 font-bold">
                  {shipment.codAmount !== null
                    ? `Rs. ${shipment.codAmount.toLocaleString("en-IN")}`
                    : "N/A"}
                </p>
              </div>
            </section>

            {/* Payment information */}
            <section className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="text-lg font-bold">
                Payment Information
              </h2>
              <p className="mt-3 text-sm text-slate-500">
                Payment mode
              </p>
              <p className="mt-1 font-semibold">
                {shipment.paymentMode || "N/A"}
              </p>
            </section>

            {/* Actual TMS timeline */}
            <section className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="text-lg font-bold">
                Actual TMS Shipment Timeline
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Events received from the TMS Sandbox API.
              </p>

              {shipment.timeline.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  No timeline events available.
                </p>
              ) : (
                <div className="mt-6 space-y-6">
                  {shipment.timeline.map((event, index) => (
                    <div key={index} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 rounded-full bg-indigo-600" />
                        {index !== shipment.timeline.length - 1 && (
                          <div className="mt-1 h-12 w-0.5 bg-indigo-100" />
                        )}
                      </div>

                      <div className="min-w-0 pb-3">
                        <p className="font-semibold">
                          {event.status || "Shipment event"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(event.timestamp)}
                        </p>

                        {event.detail && (
                          <p className="mt-2 text-sm text-slate-600">
                            {event.detail}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Prepaid form */}
            <section className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold">
                Rescue Action: Switch COD to Prepaid
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Allow the customer to pay online instead of paying cash
                at delivery.
              </p>

              <p className="mt-4 text-sm font-semibold">
                Current payment mode: {shipment.paymentMode || "N/A"}
              </p>

              {shipment.paymentMode?.toLowerCase() === "cod" ? (
                <>
                  <label className="mt-4 flex items-start gap-3 rounded-lg border bg-slate-50 p-4">
                    <input
                      type="checkbox"
                      checked={prepaidConsent}
                      onChange={(event) =>
                        setPrepaidConsent(event.target.checked)
                      }
                      className="mt-1 h-4 w-4"
                    />
                    <span className="text-sm">
                      Customer has explicitly agreed to switch this
                      shipment from COD to prepaid.
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={submitPrepaid}
                    disabled={prepaidSubmitting || !prepaidConsent}
                    className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {prepaidSubmitting
                      ? "Updating payment mode..."
                      : "Convert to Prepaid"}
                  </button>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Prepaid conversion is unavailable because this shipment
                  is not currently in COD mode.
                </p>
              )}

              {prepaidMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {prepaidMessage}
                </div>
              )}

              {prepaidError && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {prepaidError}
                </div>
              )}
            </section>

            {/* Reattempt form */}
            <section className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold">
                Rescue Action: Reattempt Delivery
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Schedule another delivery attempt after confirming
                the customer's request.
              </p>

              <form onSubmit={submitReattempt} className="mt-5 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Select delivery date
                  </label>

                  <input
                    type="date"
                    value={date}
                    min={today}
                    max={maxDate}
                    onChange={(event) => setDate(event.target.value)}
                    required
                    className="w-full rounded-lg border p-3 sm:max-w-sm"
                  />

                  <p className="mt-1 text-xs text-slate-500">
                    Today to the next 3 days. Sundays are not allowed.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Delivery time slot
                  </label>

                  <select
                    value={slot}
                    onChange={(event) => setSlot(event.target.value)}
                    className="w-full rounded-lg border bg-white p-3 sm:max-w-sm"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                  </select>
                </div>

                <label className="flex items-start gap-3 rounded-lg border bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={customerConsent}
                    onChange={(event) =>
                      setCustomerConsent(event.target.checked)
                    }
                    className="mt-1 h-4 w-4"
                  />
                  <span className="text-sm">
                    Customer has explicitly agreed to this delivery
                    reattempt and the selected date and time slot.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || !customerConsent || !date}
                  className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting ? "Sending to TMS..." : "Confirm Reattempt"}
                </button>
              </form>

              {actionMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {actionMessage}
                </div>
              )}

              {actionError && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {actionError}
                </div>
              )}
            </section>

            {/* Address form */}
            <section className="mt-6 rounded-xl border bg-white p-6">
              <h2 className="text-xl font-bold">
                Rescue Action: Update Delivery Address
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Enter the corrected delivery address only after
                receiving the customer's explicit confirmation.
              </p>

              <form onSubmit={submitAddress} className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    New Address
                  </label>
                  <textarea
                    value={addressLine1}
                    onChange={(event) =>
                      setAddressLine1(event.target.value)
                    }
                    maxLength={200}
                    required
                    rows={3}
                    placeholder="Enter corrected delivery address"
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Landmark
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(event) => setLandmark(event.target.value)}
                    maxLength={150}
                    placeholder="Nearby landmark (optional)"
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    maxLength={100}
                    required
                    placeholder="Enter city"
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Pincode
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={pincode}
                    onChange={(event) =>
                      setPincode(
                        event.target.value.replace(/\D/g, "").slice(0, 6)
                      )
                    }
                    minLength={6}
                    maxLength={6}
                    required
                    placeholder="6-digit pincode"
                    className="w-full rounded-lg border p-3 sm:max-w-sm"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    TMS will check pincode serviceability before updating.
                  </p>
                </div>

                <label className="flex items-start gap-3 rounded-lg border bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={addressConsent}
                    onChange={(event) =>
                      setAddressConsent(event.target.checked)
                    }
                    className="mt-1 h-4 w-4"
                  />
                  <span className="text-sm">
                    Customer has explicitly confirmed this corrected
                    address and authorized the address update.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={
                    addressSubmitting ||
                    !addressConsent ||
                    !addressLine1.trim() ||
                    !city.trim() ||
                    !/^\d{6}$/.test(pincode)
                  }
                  className="rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {addressSubmitting
                    ? "Checking pincode and updating..."
                    : "Validate & Update Address"}
                </button>
              </form>

              {addressMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {addressMessage}
                </div>
              )}

              {addressError && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {addressError}
                </div>
              )}
            </section>

            {/* RTO form */}
            <section className="mt-6 rounded-xl border border-rose-200 bg-white p-6">
              <h2 className="text-xl font-bold text-rose-700">
                Rescue Action: Return to Origin (RTO)
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Use this action only when the customer clearly confirms
                that they do not want the shipment delivered.
              </p>

              <form onSubmit={submitRTO} className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    RTO Reason
                  </label>

                  <textarea
                    value={rtoReason}
                    onChange={(event) =>
                      setRtoReason(event.target.value.slice(0, 200))
                    }
                    rows={3}
                    maxLength={200}
                    required
                    placeholder="Enter the customer's confirmed reason"
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <label className="flex items-start gap-3 rounded-lg border border-rose-100 bg-rose-50 p-4">
                  <input
                    type="checkbox"
                    checked={rtoConsent}
                    onChange={(event) =>
                      setRtoConsent(event.target.checked)
                    }
                    className="mt-1 h-4 w-4"
                  />

                  <span className="text-sm text-rose-900">
                    The customer has explicitly confirmed that this
                    shipment should be returned to origin. This is a
                    serious action and may not be reversible.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={
                    rtoSubmitting ||
                    !rtoConsent ||
                    !rtoReason.trim()
                  }
                  className="rounded-lg bg-rose-600 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {rtoSubmitting ? "Sending RTO request..." : "Confirm RTO"}
                </button>
              </form>

              {rtoMessage && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  {rtoMessage}
                </div>
              )}

              {rtoError && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {rtoError}
                </div>
              )}

              <p className="mt-4 text-xs text-slate-500">
                Do not submit without genuine customer confirmation.
                The checkbox alone is not proof of consent.
              </p>
            </section>

            {/* Status note */}
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">
                Rescue action status
              </p>
              <p className="mt-1 text-sm text-amber-700">
                Only customer-approved actions should be submitted.
                A successful response means TMS accepted the request.
              </p>
            </div>

            <p className="mt-5 text-xs text-slate-400">
              Customer phone numbers and addresses are excluded from
              shipment details. Address entered in this form is sent
              directly to the server-side TMS API.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
