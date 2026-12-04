"use client";
import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useOrganizer } from "../OrganizerProvider";
import {
  generateUpiPayload,
  getUpiQrCodeUrl,
  getUpiDeepLinks,
  getPaymentDeadlineStatus,
} from "@/lib/payments/upi";

interface FeeModalData {
  feeId: string;
  eventTitle: string;
  baseAmount: number;
  feeAmount: number;
  totalAmount: number;
}

const ADMIN_UPI = "crewhub.admin@okaxis";

export default function PaymentsView() {
  const { data, payPlatformFee } = useOrganizer();
  const searchParams = useSearchParams();
  const initialEventId = searchParams?.get("eventId");

  const [subTab, setSubTab] = useState<"FUNDING" | "WORKERS">("FUNDING");
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    if (initialEventId && initialEventId !== "ALL") return initialEventId;
    return "ALL";
  });
  const [eventSearch, setEventSearch] = useState("");
  const [volunteerSearch, setVolunteerSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    if (initialEventId) {
      setSelectedEventId(initialEventId);
    }
  }, [initialEventId]);

  // State for Event Saved Payment + Fee Modal
  const [feeModal, setFeeModal] = useState<FeeModalData | null>(null);
  const [feeUtrInput, setFeeUtrInput] = useState("");
  const [feeCopySuccess, setFeeCopySuccess] = useState(false);
  const [feeSubmitting, setFeeSubmitting] = useState(false);
  const [feeErrorMsg, setFeeErrorMsg] = useState<string | null>(null);

  const { applicants, events } = data;
  const workerPayments = applicants.filter((a) => a.status === "CONFIRMED");

  const filteredEventPills = useMemo(() => {
    if (!eventSearch.trim()) return events;
    const q = eventSearch.trim().toLowerCase();
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.city && e.city.toLowerCase().includes(q)) ||
        (e.venue && e.venue.toLowerCase().includes(q))
    );
  }, [events, eventSearch]);

  const filteredWorkerPayments = useMemo(() => {
    return workerPayments.filter((w) => {
      if (selectedEventId !== "ALL" && w.eventId !== selectedEventId) return false;
      const pay = w.payment;
      const payStatus = pay?.status || "PENDING";
      if (statusFilter !== "ALL" && payStatus !== statusFilter) return false;
      if (volunteerSearch.trim()) {
        const q = volunteerSearch.trim().toLowerCase();
        const matchName = w.workerName.toLowerCase().includes(q);
        const matchRole = w.jobName.toLowerCase().includes(q);
        const matchEvent = w.eventTitle.toLowerCase().includes(q);
        if (!matchName && !matchRole && !matchEvent) return false;
      }
      return true;
    });
  }, [workerPayments, selectedEventId, statusFilter, volunteerSearch]);

  const currentEventCrew = useMemo(() => {
    return workerPayments.filter((w) => selectedEventId === "ALL" || w.eventId === selectedEventId);
  }, [workerPayments, selectedEventId]);

  const currentCrewCount = currentEventCrew.length;
  const currentWageBudget = currentEventCrew.reduce((acc, w) => acc + (w.payment?.amount || w.wage), 0);
  const currentSettledCrew = currentEventCrew.filter((w) => w.payment?.status === "CONFIRMED");
  const currentSettledAmount = currentSettledCrew.reduce((acc, w) => acc + (w.payment?.amount || w.wage), 0);
  const currentPendingCrew = currentEventCrew.filter((w) => !w.payment || w.payment.status === "PENDING" || w.payment.status === "DISPUTED");
  const currentPendingAmount = currentPendingCrew.reduce((acc, w) => acc + (w.payment?.amount || w.wage), 0);

  const filteredPlatformEvents = useMemo(() => {
    return events.filter((e) => {
      if (!e.platformFee) return false;
      if (selectedEventId !== "ALL" && e.id !== selectedEventId) return false;
      if (eventSearch.trim()) {
        const q = eventSearch.trim().toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          (e.city && e.city.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [events, selectedEventId, eventSearch]);

  const totalPaidToCrewHub = filteredPlatformEvents
    .filter((e) => e.platformFee?.status === "PAID")
    .reduce((acc, e) => acc + (e.platformFee!.baseAmount + e.platformFee!.feeAmount), 0);

  const totalPendingToCrewHub = filteredPlatformEvents
    .filter((e) => e.platformFee?.status === "PENDING")
    .reduce((acc, e) => acc + (e.platformFee!.baseAmount + e.platformFee!.feeAmount), 0);

  const handleCopyFeeUpi = (upiId: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(upiId);
      setFeeCopySuccess(true);
      setTimeout(() => setFeeCopySuccess(false), 2000);
    }
  };

  const handleSubmitFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeModal) return;
    if (!feeUtrInput.trim()) {
      setFeeErrorMsg("Please enter the UPI Reference or UTR number.");
      return;
    }

    setFeeSubmitting(true);
    setFeeErrorMsg(null);
    try {
      await payPlatformFee(feeModal.feeId, feeUtrInput.trim());
      setFeeModal(null);
      setFeeUtrInput("");
    } catch (err: any) {
      setFeeErrorMsg(err?.message || "Failed to save payment. Please try again.");
    } finally {
      setFeeSubmitting(false);
    }
  };

  const feePayload = feeModal
    ? generateUpiPayload({
        payeeUpi: ADMIN_UPI,
        payeeName: "CrewHub Technologies",
        amount: feeModal.totalAmount,
        transactionNote: `EventPay - ${feeModal.eventTitle.slice(0, 18)}`,
      })
    : "";
  const feeQrUrl = feePayload ? getUpiQrCodeUrl(feePayload, 220) : "";
  const feeLinks = feePayload ? getUpiDeepLinks(feePayload) : null;

  return (
    <div className="org-crew-container">
      {/* Header */}
      <div className="org-crew-header">
        <div>
          <h2>Saved Payments &amp; Volunteer Pay Status</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Pay volunteer wages + 10% CrewHub fee when publishing an event. CrewHub saves the money safely and pays every volunteer after they check out.
          </p>
        </div>
      </div>

      {/* Info Banner */}
      <div
        style={{
          background: "#eef4ff",
          border: "1px solid #c7d9fe",
          borderRadius: "16px",
          padding: "14px 18px",
          marginTop: "14px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <span className="ms" style={{ fontSize: "24px", color: "#1d4ed8", flexShrink: 0 }}>
          verified_user
        </span>
        <div style={{ fontSize: "13.5px", color: "#1e3a8a", lineHeight: 1.45 }}>
          <b>CrewHub Saves Your Payments:</b> Organizers do not need volunteer phone numbers or UPI IDs. Pay once when publishing, mark attendance on event day, and CrewHub Admin pays all volunteers for you.
        </div>
      </div>

      {/* Sub Tabs in Capsule Style */}
      <div className="capsule-filter-container" style={{ marginTop: "16px" }}>
        <div className="capsule-filter-label">
          <span className="ms">category</span> View:
        </div>
        <div className="capsule-pills-scroll">
          <button
            type="button"
            className={`capsule-pill ${subTab === "FUNDING" ? "active" : ""}`}
            onClick={() => setSubTab("FUNDING")}
          >
            Event Saved Payments ({events.filter((e) => e.platformFee).length})
          </button>
          <button
            type="button"
            className={`capsule-pill ${subTab === "WORKERS" ? "active" : ""}`}
            onClick={() => setSubTab("WORKERS")}
          >
            Volunteer Pay Status ({workerPayments.length})
          </button>
        </div>
      </div>

      {/* Capsule Style Event Selector */}
      <div className="capsule-filter-container" style={{ marginTop: "12px" }}>
        <div className="capsule-filter-label">
          <span className="ms">calendar_month</span> Select Event:
        </div>
        <div className="capsule-pills-scroll">
          <button
            type="button"
            className={`capsule-pill ${selectedEventId === "ALL" ? "active" : ""}`}
            onClick={() => setSelectedEventId("ALL")}
          >
            All Events ({events.length})
          </button>
          {filteredEventPills.map((e) => {
            const confirmedInEvent = applicants.filter(
              (a) => a.eventId === e.id && a.status === "CONFIRMED"
            ).length;
            return (
              <button
                key={e.id}
                type="button"
                className={`capsule-pill ${selectedEventId === e.id ? "active" : ""}`}
                onClick={() => setSelectedEventId(e.id)}
              >
                {e.title}
                <span className="capsule-mini-badge">{confirmedInEvent}/{e.totalVacancies}</span>
              </button>
            );
          })}
          {filteredEventPills.length === 0 && (
            <span style={{ fontSize: "12px", color: "var(--muted)", padding: "4px 8px", whiteSpace: "nowrap" }}>
              No events matching &ldquo;{eventSearch}&rdquo;
            </span>
          )}
        </div>
        <div className="capsule-search-box">
          <span className="ms capsule-search-icon">search</span>
          <input
            type="search"
            className="capsule-search-input"
            placeholder="Search event by name or city..."
            value={eventSearch}
            onChange={(e) => setEventSearch(e.target.value)}
          />
          {eventSearch && (
            <button
              type="button"
              className="capsule-search-clear"
              onClick={() => setEventSearch("")}
              title="Clear event search"
            >
              <span className="ms" style={{ fontSize: "14px" }}>close</span>
            </button>
          )}
        </div>
      </div>

      {subTab === "FUNDING" ? (
        <>
          <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
            <div className="capsule-stat-pill" style={{ background: "#e6f7ef", color: "#05944f" }}>
              <span className="ms">account_balance</span>
              <span>Total Paid to CrewHub: <b>₹{totalPaidToCrewHub.toLocaleString("en-IN")}</b></span>
            </div>
            <div
              className="capsule-stat-pill"
              style={{
                background: totalPendingToCrewHub > 0 ? "#fffbe6" : "#f8fafc",
                color: totalPendingToCrewHub > 0 ? "#b45309" : "var(--muted)",
                border: totalPendingToCrewHub > 0 ? "1px solid #ffe58f" : "1px solid var(--line)",
              }}
            >
              <span className="ms">pending_actions</span>
              <span>Unpaid Events: <b>₹{totalPendingToCrewHub.toLocaleString("en-IN")}</b></span>
            </div>
          </div>

          <div className="panel" style={{ marginTop: "16px" }}>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Volunteer Pay (Saved)</th>
                    <th>CrewHub Fee (10%)</th>
                    <th>Total Paid</th>
                    <th>Status</th>
                    <th>UTR Reference</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlatformEvents.map((e) => {
                    const fee = e.platformFee;
                    if (!fee) return null;
                    const totalAmount = fee.baseAmount + fee.feeAmount;

                    return (
                      <tr key={e.id}>
                        <td>
                          <b>{e.title}</b>
                          <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                            {e.category} · {e.city}
                          </div>
                        </td>
                        <td>₹{fee.baseAmount.toLocaleString("en-IN")}</td>
                        <td>₹{fee.feeAmount.toLocaleString("en-IN")}</td>
                        <td>
                          <b style={{ color: "#111", fontSize: "15px" }}>₹{totalAmount.toLocaleString("en-IN")}</b>
                        </td>
                        <td>
                          <span className={`badge-pay badge-pay-${fee.status.toLowerCase()}`}>
                            {fee.status === "PAID" ? "PAID" : fee.status === "WAIVED" ? "NO FEE" : "NOT PAID"}
                          </span>
                        </td>
                        <td>
                          {fee.receiptRef ? (
                            <code style={{ fontSize: "12px", background: "#f0f0f8", padding: "2px 6px", borderRadius: "4px" }}>
                              {fee.receiptRef}
                            </code>
                          ) : (
                            <span style={{ color: "var(--muted)" }}>–</span>
                          )}
                        </td>
                        <td>
                          {fee.status === "PENDING" ? (
                            <button
                              type="button"
                              className="btn primary sm"
                              style={{ padding: "6px 14px", fontSize: "12px", borderRadius: "999px" }}
                              onClick={() => {
                                setFeeModal({
                                  feeId: fee.id,
                                  eventTitle: e.title,
                                  baseAmount: fee.baseAmount,
                                  feeAmount: fee.feeAmount,
                                  totalAmount,
                                });
                                setFeeUtrInput("");
                                setFeeErrorMsg(null);
                              }}
                            >
                              <span className="ms" style={{ fontSize: "14px" }}>qr_code_2</span>
                              Pay Event
                            </button>
                          ) : (
                            <span style={{ fontSize: "12px", color: "var(--green)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <span className="ms" style={{ fontSize: "16px" }}>check_circle</span> Paid
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPlatformEvents.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                        No event payment records match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Status & Volunteer Search Filter Bar */}
          <div className="capsule-filter-container" style={{ marginTop: "12px" }}>
            <div className="capsule-filter-label">
              <span className="ms">filter_list</span> Pay Status:
            </div>
            <div className="capsule-pills-scroll">
              {["ALL", "PENDING", "RECORDED", "CONFIRMED", "DISPUTED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`capsule-pill ${statusFilter === st ? "active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "ALL"
                    ? `All (${workerPayments.filter((w) => selectedEventId === "ALL" || w.eventId === selectedEventId).length})`
                    : st === "RECORDED"
                    ? "Sent by Admin"
                    : st === "CONFIRMED"
                    ? "Paid & Received"
                    : st.replace(/_/g, " ")}
                </button>
              ))}
            </div>
            <div className="capsule-search-box">
              <span className="ms capsule-search-icon">search</span>
              <input
                type="search"
                className="capsule-search-input"
                placeholder="Search volunteer by name or role..."
                value={volunteerSearch}
                onChange={(e) => setVolunteerSearch(e.target.value)}
              />
              {volunteerSearch && (
                <button
                  type="button"
                  className="capsule-search-clear"
                  onClick={() => setVolunteerSearch("")}
                  title="Clear search"
                >
                  <span className="ms" style={{ fontSize: "14px" }}>close</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Summary Pill Strip */}
          <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
            <div className="capsule-stat-pill" style={{ background: "#f0f4ff", color: "#1e40af" }}>
              <span className="ms">group</span>
              <span>Confirmed Volunteers: <b>{currentCrewCount}</b></span>
            </div>
            <div className="capsule-stat-pill" style={{ background: "#f8fafc", border: "1px solid var(--line)" }}>
              <span className="ms">payments</span>
              <span>Total Volunteer Pay: <b>₹{currentWageBudget.toLocaleString("en-IN")}</b></span>
            </div>
            <div className="capsule-stat-pill" style={{ background: "#e6f7ef", color: "#05944f" }}>
              <span className="ms">check_circle</span>
              <span>Paid by Admin: <b>₹{currentSettledAmount.toLocaleString("en-IN")}</b> ({currentSettledCrew.length})</span>
            </div>
            <div className="capsule-stat-pill" style={{ background: "#fffbe6", color: "#b45309", border: "1px solid #ffe58f" }}>
              <span className="ms">hourglass_top</span>
              <span>Waiting for Admin: <b>₹{currentPendingAmount.toLocaleString("en-IN")}</b> ({currentPendingCrew.length})</span>
            </div>
          </div>

          <div className="panel" style={{ marginTop: "16px" }}>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Volunteer</th>
                    <th>Event &amp; Role</th>
                    <th>Agreed Pay</th>
                    <th>Attendance / 24h Time</th>
                    <th>Pay Status</th>
                    <th>Admin UTR Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWorkerPayments.map((w) => {
                    const pay = w.payment;
                    const payStatus = pay?.status || "PENDING";
                    const amount = pay?.amount || w.wage;
                    const deadlineStatus = getPaymentDeadlineStatus(pay?.deadlineAt, payStatus);
                    const isCheckedOut = w.attendance?.status === "CHECKED_OUT";

                    return (
                      <tr key={w.id}>
                        <td>
                          <b>{w.workerName}</b>
                          <div style={{ fontSize: "12px", color: "var(--muted)", marginTop: "2px" }}>
                            {w.workerCity} · Paid by CrewHub Admin
                          </div>
                        </td>
                        <td>
                          <div><b>{w.jobName}</b></div>
                          <div style={{ fontSize: "12px", color: "var(--muted)" }}>{w.eventTitle}</div>
                        </td>
                        <td>
                          <div style={{ fontSize: "15px", fontWeight: 700, color: "#111" }}>
                            ₹{amount.toLocaleString("en-IN")}
                          </div>
                          <span style={{ fontSize: "10px", color: "#16a34a", fontWeight: 600 }}>
                            Saved with CrewHub
                          </span>
                        </td>
                        <td>
                          {isCheckedOut || pay?.deadlineAt ? (
                            <span
                              style={{
                                display: "inline-block",
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: "999px",
                                background: "#eef4ff",
                                color: "#1e40af",
                              }}
                            >
                              {payStatus === "CONFIRMED" ? "Paid" : isCheckedOut ? "Checked Out · Admin Paying" : deadlineStatus.formattedLabel}
                            </span>
                          ) : (
                            <span style={{ fontSize: "12px", color: "var(--muted)" }}>
                              Waiting for Check-out
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`badge-pay badge-pay-${payStatus.toLowerCase()}`}>
                            {payStatus === "RECORDED"
                              ? "Sent by Admin"
                              : payStatus === "DISPUTED"
                              ? "Needs Admin Help"
                              : payStatus === "PENDING"
                              ? "Waiting for Admin"
                              : "Paid"}
                          </span>
                        </td>
                        <td>
                          {pay?.upiReference ? (
                            <code
                              style={{
                                fontSize: "12px",
                                background: "#f0f0f8",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                fontFamily: "monospace",
                              }}
                            >
                              {pay.upiReference}
                            </code>
                          ) : (
                            <span style={{ color: "var(--muted)", fontSize: "12px" }}>Waiting for Admin</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredWorkerPayments.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                        {workerPayments.length === 0
                          ? "No confirmed volunteers yet."
                          : "No volunteer payment records match your search."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* EVENT SAVED PAYMENT + FEE MODAL */}
      {feeModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "28px",
              width: "100%",
              maxWidth: "480px",
              maxHeight: "calc(100vh - 32px)",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h3 style={{ margin: 0, fontSize: "19px" }}>Pay CrewHub for Event</h3>
              <button
                type="button"
                onClick={() => setFeeModal(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}
              >
                <span className="ms">close</span>
              </button>
            </div>

            <p style={{ fontSize: "13px", color: "var(--muted)", margin: "0 0 14px" }}>
              Pay the volunteer wages + 10% CrewHub fee for <b>{feeModal.eventTitle}</b>. CrewHub saves this money safely and pays every volunteer after the event.
            </p>

            <div style={{ background: "#f7f7fc", border: "1px solid var(--line)", borderRadius: "14px", padding: "12px 14px", marginBottom: "14px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>Volunteer Pay (Saved):</span>
                <b>₹{feeModal.baseAmount.toLocaleString("en-IN")}</b>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span>CrewHub Service Fee (10%):</span>
                <b>₹{feeModal.feeAmount.toLocaleString("en-IN")}</b>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid var(--line)", fontWeight: 700, fontSize: "15px" }}>
                <span>Total to Pay:</span>
                <span style={{ color: "var(--blue)" }}>₹{feeModal.totalAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div style={{ textAlign: "center", margin: "14px 0" }}>
              {feeQrUrl && (
                <img
                  src={feeQrUrl}
                  alt="CrewHub Admin UPI QR"
                  width={180}
                  height={180}
                  style={{ display: "block", margin: "0 auto", borderRadius: "10px", border: "1px solid #ddd" }}
                />
              )}
              {feeLinks && (
                <div style={{ marginTop: "8px", fontSize: "12px" }}>
                  <a href={feeLinks.standard} style={{ color: "var(--blue)", fontWeight: 600 }}>Open in UPI App</a>
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "#f8fafc",
                padding: "8px 12px",
                borderRadius: "10px",
                marginBottom: "14px",
              }}
            >
              <div>
                <small style={{ color: "#64748b", fontSize: "11px" }}>CrewHub Admin UPI ID</small>
                <div style={{ fontWeight: 600, fontSize: "13px", fontFamily: "monospace" }}>{ADMIN_UPI}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyFeeUpi(ADMIN_UPI)}
                style={{
                  background: "#fff",
                  border: "1px solid #ccc",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  cursor: "pointer",
                }}
              >
                {feeCopySuccess ? "Copied" : "Copy"}
              </button>
            </div>

            <form onSubmit={handleSubmitFee}>
              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>
                  <span>UPI Reference / UTR</span>
                  <button
                    type="button"
                    style={{ background: "none", border: "none", color: "var(--blue)", fontSize: "12px", cursor: "pointer", textDecoration: "underline" }}
                    onClick={() => setFeeUtrInput(`UTR-${Date.now().toString().slice(-8)}`)}
                  >
                    Autofill Demo UTR
                  </button>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 402819283741 or UTR-..."
                  value={feeUtrInput}
                  onChange={(e) => setFeeUtrInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1.5px solid #ccc",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {feeErrorMsg && (
                <div style={{ color: "#b91c1c", fontSize: "12px", marginBottom: "12px" }}>
                  {feeErrorMsg}
                </div>
              )}

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button type="button" className="btn sec" onClick={() => setFeeModal(null)} disabled={feeSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" disabled={feeSubmitting} style={{ background: "#111", color: "#fff" }}>
                  {feeSubmitting ? "Saving..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
