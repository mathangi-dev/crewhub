"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import PillNav, { type NavItem } from "@/components/worker/PillNav";
import EventSearchSelect from "@/components/organizer/EventSearchSelect";
import type { AdminDashboardData } from "@/lib/admin/types";
import {
  generateUpiPayload,
  getUpiQrCodeUrl,
  getUpiDeepLinks,
  getPaymentDeadlineStatus,
} from "@/lib/payments/upi";

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/admin?tab=overview", icon: "dashboard", match: (p) => p.includes("overview") || p === "/admin" },
  { label: "Payments", href: "/admin?tab=finance", icon: "payments", match: (p) => p.includes("finance") || p.includes("fees") },
  { label: "Live Attendance", href: "/admin?tab=attendance", icon: "how_to_reg", match: (p) => p.includes("attendance") },
  { label: "Manage Events", href: "/admin?tab=events", icon: "event", match: (p) => p.includes("events") },
  { label: "Manage Users", href: "/admin?tab=users", icon: "group", match: (p) => p.includes("users") },
  { label: "Help & Disputes", href: "/admin?tab=support", icon: "support_agent", match: (p) => p.includes("support") || p.includes("disputes") },
];

export default function AdminDashboard({ initialData }: { initialData: AdminDashboardData }) {
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = (searchParams?.get("tab") || "overview").toLowerCase();
  const activePath = `/admin?tab=${currentTab}`;

  const tab =
    currentTab === "finance" || currentTab === "fees"
      ? "FEES"
      : currentTab === "attendance"
      ? "ATTENDANCE"
      : currentTab === "events"
      ? "EVENTS"
      : currentTab === "users"
      ? "USERS"
      : currentTab === "support" || currentTab === "disputes"
      ? "DISPUTES"
      : "OVERVIEW";

  const [userSubTab, setUserSubTab] = useState<"ORGANIZERS" | "VOLUNTEERS">("ORGANIZERS");
  const [financeSubTab, setFinanceSubTab] = useState<"PAYOUTS" | "FEES">("PAYOUTS");
  const [payoutStatusFilter, setPayoutStatusFilter] = useState<string>("ALL");
  const [payoutModal, setPayoutModal] = useState<{
    targetId: string;
    workerName: string;
    workerPhone: string;
    workerUpi: string;
    eventTitle: string;
    jobName: string;
    amount: number;
    existingUtr: string;
  } | null>(null);
  const [payoutUtrInput, setPayoutUtrInput] = useState("");
  const [payoutCopySuccess, setPayoutCopySuccess] = useState(false);
  const [payoutSubmitting, setPayoutSubmitting] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<{
    kind: "ORGANIZER" | "VOLUNTEER";
    id: string;
  } | null>(null);

  const inspectedOrganizer =
    selectedUserProfile?.kind === "ORGANIZER"
      ? data.organizers.find((o) => o.id === selectedUserProfile.id) ?? null
      : null;
  const inspectedVolunteer =
    selectedUserProfile?.kind === "VOLUNTEER"
      ? data.volunteers.find((v) => v.id === selectedUserProfile.id) ?? null
      : null;

  // Admin Change Password State
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSubmitting, setPwSubmitting] = useState(false);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".rel")) setProfileOpen(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, []);

  // Filters
  const [selectedEventId, setSelectedEventId] = useState<string>("ALL");
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<string>("ALL");
  const [eventStatusFilter, setEventStatusFilter] = useState<string>("ALL");
  const [feeStatusFilter, setFeeStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // States for actions & modal dialog
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeDialog, setActiveDialog] = useState<{
    title: string;
    body: string;
    inputPlaceholder?: string;
    defaultValue?: string;
    confirmText?: string;
    onConfirm: (val: string) => Promise<void>;
  } | null>(null);
  const [dialogInput, setDialogInput] = useState("");

  const toast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (!curPw) return setPwError("Enter your current password.");
    if (newPw.length < 8) return setPwError("New password must be at least 8 characters.");
    if (newPw === curPw) return setPwError("New password must be different from current password.");
    if (newPw !== confirmPw) return setPwError("New passwords do not match.");

    setPwSubmitting(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cur: curPw, n1: newPw }),
      });
      const resData = await res.json();
      setPwSubmitting(false);
      if (res.ok) {
        toast("Admin password updated successfully");
        setShowChangePassword(false);
        setCurPw("");
        setNewPw("");
        setConfirmPw("");
      } else {
        setPwError(resData.error?.message || "Failed to update password");
      }
    } catch {
      setPwSubmitting(false);
      setPwError("Network error updating password");
    }
  };

  const refreshData = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/admin/data");
      if (res.ok) {
        const fresh = await res.json();
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  // Admin Actions
  const handleVerifyFee = (feeId: string, eventTitle: string, amount: number) => {
    const defaultRef = `UTR-${Date.now().toString().slice(-8)}`;
    setDialogInput(defaultRef);
    setActiveDialog({
      title: "Confirm Event Payment",
      body: `Confirm that organizer paid ₹${amount.toLocaleString("en-IN")} (volunteer pay + 10% CrewHub fee) for "${eventTitle}". Enter UPI / UTR reference:`,
      inputPlaceholder: "e.g. UTR-20261204-918231",
      defaultValue: defaultRef,
      confirmText: "Mark Paid",
      onConfirm: async (val) => {
        const res = await fetch(`/api/admin/platform-fee/${feeId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "PAID", receiptRef: val }),
        });
        if (res.ok) {
          toast("Event payment confirmed and marked Paid");
          await refreshData();
        } else {
          toast("Failed to update payment status");
        }
      },
    });
  };

  const handleWaiveFee = (feeId: string, eventTitle: string) => {
    setActiveDialog({
      title: "Cancel Fee (Make Event Free)",
      body: `Do you want to remove the fee for "${eventTitle}"? Write a short reason:`,
      inputPlaceholder: "e.g. Free community event",
      confirmText: "Remove Fee",
      onConfirm: async (val) => {
        const res = await fetch(`/api/admin/platform-fee/${feeId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "WAIVED", receiptRef: `FREE: ${val}` }),
        });
        if (res.ok) {
          toast("Fee removed — event marked Free");
          await refreshData();
        } else {
          toast("Failed to remove fee");
        }
      },
    });
  };

  const handleToggleOrganizerVerification = async (userId: string, currentVerified: boolean) => {
    try {
      const res = await fetch(`/api/admin/organizers/${userId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verified: !currentVerified }),
      });
      if (res.ok) {
        toast(!currentVerified ? "Organizer verified successfully!" : "Organizer verification revoked");
        await refreshData();
      } else {
        toast("Failed to update verification status");
      }
    } catch {
      toast("Error updating verification");
    }
  };

  const handleToggleUserAccountStatus = (
    userId: string,
    userName: string,
    currentStatus: string,
    defaultReason?: string
  ) => {
    const nextStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    if (nextStatus === "SUSPENDED") {
      setDialogInput(defaultReason || "");
      setActiveDialog({
        title: `Suspend Account: ${userName}`,
        body: `Are you sure you want to suspend ${userName}'s account? This will block their login and prevent creating or applying for events. Enter an optional reason:`,
        inputPlaceholder: "e.g. Excessive cancellations / Unsettled worker payments / Policy violation",
        defaultValue: defaultReason || "",
        confirmText: "Suspend Account",
        onConfirm: async (val) => {
          const res = await fetch(`/api/admin/users/${userId}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: nextStatus, reason: val }),
          });
          if (res.ok) {
            toast(`Account suspended: ${userName}`);
            await refreshData();
          } else {
            toast("Failed to update user account");
          }
        },
      });
    } else {
      setDialogInput("");
      setActiveDialog({
        title: `Reactivate Account: ${userName}`,
        body: `Restore ${userName}'s account to Active status? They will be allowed to log in and participate on CrewHub again.`,
        confirmText: "Reactivate Account",
        onConfirm: async () => {
          const res = await fetch(`/api/admin/users/${userId}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: nextStatus }),
          });
          if (res.ok) {
            toast(`Account reactivated: ${userName}`);
            await refreshData();
          } else {
            toast("Failed to update user account");
          }
        },
      });
    }
  };

  const handleEventStatusAction = (eventId: string, eventTitle: string, newStatus: string) => {
    if (newStatus === "SUSPENDED") {
      setActiveDialog({
        title: "Suspend Event",
        body: `Specify the violation or reason for suspending "${eventTitle}":`,
        inputPlaceholder: "e.g. Unverified location / wage non-compliance",
        confirmText: "Suspend Event",
        onConfirm: async (val) => {
          const res = await fetch(`/api/admin/events/${eventId}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "SUSPENDED", suspendedReason: val }),
          });
          if (res.ok) {
            toast("Event has been suspended");
            await refreshData();
          } else {
            toast("Failed to suspend event");
          }
        },
      });
    } else {
      setActiveDialog({
        title: `Change Event Status to ${newStatus}`,
        body: `Are you sure you want to mark "${eventTitle}" as ${newStatus}?`,
        confirmText: `Set to ${newStatus}`,
        onConfirm: async () => {
          const res = await fetch(`/api/admin/events/${eventId}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus }),
          });
          if (res.ok) {
            toast(`Event status set to ${newStatus}`);
            await refreshData();
          } else {
            toast("Failed to update event status");
          }
        },
      });
    }
  };

  const handleResolveDispute = (paymentId: string, workerName: string, amount: number) => {
    setActiveDialog({
      title: "Resolve Wage Dispute",
      body: `Confirm that Admin UPI payout of ₹${amount} to ${workerName} has been verified and settled. Enter UTR reference or resolution notes:`,
      inputPlaceholder: "e.g. Verified Admin UPI receipt with bank ref #92019",
      confirmText: "Confirm Settlement",
      onConfirm: async (val) => {
        const res = await fetch(`/api/admin/disputes/${paymentId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "CONFIRMED", disputeNote: `Resolved by admin: ${val}` }),
        });
        if (res.ok) {
          toast("Payment dispute marked as CONFIRMED");
          await refreshData();
        } else {
          toast("Failed to resolve dispute");
        }
      },
    });
  };

  const handleSubmitAdminPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModal) return;
    if (!payoutUtrInput.trim()) {
      setPayoutError("Please enter the 12-digit UPI UTR / Transaction Reference number.");
      return;
    }

    setPayoutSubmitting(true);
    setPayoutError(null);
    try {
      const res = await fetch(`/api/admin/payouts/${payoutModal.targetId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiReference: payoutUtrInput.trim() }),
      });
      const resData = await res.json();
      if (!res.ok) {
        setPayoutError(resData?.error?.message || "Failed to record volunteer payout.");
        return;
      }
      toast(`Payout sent & recorded for ${payoutModal.workerName}!`);
      setPayoutModal(null);
      setPayoutUtrInput("");
      await refreshData();
    } catch {
      setPayoutError("Network error while recording payout.");
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const handleResolveTicket = async (ticketId: string, nextStatus: string) => {
    const res = await fetch(`/api/admin/tickets/${ticketId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast(`Ticket marked as ${nextStatus}`);
      await refreshData();
    } else {
      toast("Failed to update ticket");
    }
  };

  // Filtered views
  const filteredAttendance = data.attendanceList.filter((a) => {
    if (selectedEventId !== "ALL" && a.eventId !== selectedEventId) return false;
    if (attendanceStatusFilter !== "ALL" && a.status !== attendanceStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.workerName.toLowerCase().includes(q) ||
        a.eventTitle.toLowerCase().includes(q) ||
        a.jobName.toLowerCase().includes(q) ||
        a.workerCity.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredFees = data.platformFees.filter((f) => {
    if (feeStatusFilter !== "ALL" && f.status !== feeStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        f.eventTitle.toLowerCase().includes(q) ||
        f.organizerName.toLowerCase().includes(q) ||
        f.organizerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredWorkerPayouts = (data.workerPayouts || []).filter((p) => {
    if (selectedEventId !== "ALL" && p.eventId !== selectedEventId) return false;
    if (payoutStatusFilter !== "ALL" && p.paymentStatus !== payoutStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.workerName.toLowerCase().includes(q) ||
        p.eventTitle.toLowerCase().includes(q) ||
        p.jobName.toLowerCase().includes(q) ||
        (p.workerUpi || "").toLowerCase().includes(q) ||
        p.workerPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredEvents = data.events.filter((e) => {
    if (eventStatusFilter !== "ALL" && e.status !== eventStatusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        e.title.toLowerCase().includes(q) ||
        e.organizerName.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredOrganizers = data.organizers.filter((o) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        o.orgName.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredVolunteers = data.volunteers.filter((v) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        v.name.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.skills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="wk org-shell">
      {/* Admin Capsule Header */}
      <header className="bar">
        <div className="wrap pnrow">
          <Link className="brand" href="/admin" aria-label="CrewHub Admin">
            CrewHub <span className="org-tag" style={{ background: "var(--butter)" }}>Admin</span>
          </Link>
          <PillNav items={ADMIN_NAV_ITEMS} pathname={activePath} />
          <span className="sp" />

          {/* Sync Refresh Button */}
          <button
            className="ib"
            aria-label="Refresh Dashboard Data"
            title="Sync Live Data"
            onClick={refreshData}
            disabled={refreshing}
          >
            <span className="ms" style={{ animation: refreshing ? "spin 1s linear infinite" : "none" }}>
              refresh
            </span>
          </button>

          {/* Avatar & Profile Dropdown matching WorkerShell and OrganizerShell */}
          <div className="rel">
            <button
              className="av"
              id="admin-avb"
              aria-label="Admin profile menu"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              AD
            </button>
            {profileOpen && (
              <div className="dd sm" style={{ minWidth: "220px" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
                  <div style={{ fontWeight: 700, fontSize: "15px" }}>CrewHub Administrator</div>
                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>admin@crewhub.demo</div>
                  <span className="badge-verified" style={{ marginTop: "4px", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <span className="ms" style={{ fontSize: "14px" }}>shield</span> Super Admin
                  </span>
                </div>
                <Link className="mi" href="/admin?tab=overview" onClick={() => setProfileOpen(false)}>
                  <span className="ms">dashboard</span>Dashboard Overview
                </Link>
                <Link className="mi" href="/admin?tab=finance" onClick={() => setProfileOpen(false)}>
                  <span className="ms">payments</span>Saved Payments &amp; Payouts
                </Link>
                <Link className="mi" href="/admin?tab=attendance" onClick={() => setProfileOpen(false)}>
                  <span className="ms">how_to_reg</span>Live Attendance
                </Link>
                <Link className="mi" href="/admin?tab=events" onClick={() => setProfileOpen(false)}>
                  <span className="ms">event</span>Manage Events
                </Link>
                <Link className="mi" href="/admin?tab=users" onClick={() => setProfileOpen(false)}>
                  <span className="ms">group</span>Manage Users
                </Link>
                <button
                  className="mi"
                  onClick={() => {
                    setProfileOpen(false);
                    setShowChangePassword(true);
                    setPwError("");
                  }}
                >
                  <span className="ms">lock</span>Change Password
                </button>
                <button className="mi" onClick={logout} style={{ color: "var(--red)" }}>
                  <span className="ms">logout</span>Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main>
        <div className="wrap">
          {/* TAB 1: EXECUTIVE OVERVIEW */}
          {tab === "OVERVIEW" && (
            <div>
              {/* Executive Hero Banner */}
              <div className="hero2" style={{ marginBottom: "24px" }}>
                <div className="top">
                  <span className="hi">CrewHub Admin Dashboard</span>
                  <span className="badge-verified">
                    <span className="ms" style={{ fontSize: "14px" }}>verified</span> System Running Smoothly
                  </span>
                </div>
                <h1>
                  Payments &amp; <span className="lav">Team Overview</span>
                </h1>
                <p style={{ color: "#d6d6d6", margin: "0", fontSize: "15px" }}>
                  Managing ₹{data.stats.totalGMV.toLocaleString("en-IN")} in total volunteer pay across {data.stats.totalEvents} events (with 10% CrewHub service fee).
                </p>
              </div>

              {/* 4 Pastel Financial & Core Operational KPI Cards */}
              <div className="stats" style={{ marginBottom: "24px" }}>
                <div className="stat s0" style={{ background: "var(--lav)" }}>
                  <span className="ic"><span className="ms">account_balance</span></span>
                  <div>
                    <strong>₹{(data.stats.totalEscrowCollected || 0).toLocaleString("en-IN")}</strong>
                    <small>Saved Event Payments</small>
                  </div>
                </div>
                <div className="stat s1" style={{ background: "var(--mint)" }}>
                  <span className="ic"><span className="ms">payments</span></span>
                  <div>
                    <strong>₹{data.stats.totalRevenueCollected.toLocaleString("en-IN")}</strong>
                    <small>10% CrewHub Fee Collected</small>
                  </div>
                </div>
                <div className="stat s2" style={{ background: "var(--butter)" }}>
                  <span className="ic"><span className="ms">pending_actions</span></span>
                  <div>
                    <strong>₹{(data.stats.totalVolunteerPayoutsPending || 0).toLocaleString("en-IN")}</strong>
                    <small>Volunteer Pay Waiting ({data.stats.pendingPayoutsCount || 0})</small>
                  </div>
                </div>
                <div className="stat s3" style={{ background: "var(--sky)" }}>
                  <span className="ic"><span className="ms">group</span></span>
                  <div>
                    <strong>{data.stats.totalWorkers}</strong>
                    <small>Registered Volunteers</small>
                  </div>
                </div>
              </div>

              {/* Operational Action Items Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px", marginBottom: "28px" }}>
                {/* Alert 1: Volunteer Payouts */}
                <div className="panel" style={{ padding: "20px", borderLeft: "4px solid var(--butter)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="ms" style={{ color: "#b57c00" }}>qr_code_2</span>
                      <h4 style={{ margin: 0, fontSize: "16px" }}>Pay Volunteers</h4>
                    </div>
                    <span className="badge-pay badge-pay-pending">
                      {data.stats.pendingPayoutsCount || 0} Waiting
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--muted)", margin: "10px 0 16px" }}>
                    Organizers pay CrewHub before the event starts. Pay volunteers directly via UPI after they check out.
                  </p>
                  <button className="btn sm" onClick={() => { setFinanceSubTab("PAYOUTS"); router.push("/admin?tab=finance"); }}>
                    Pay Volunteers ({data.stats.pendingPayoutsCount || 0})
                  </button>
                </div>

                {/* Alert 2: Organizer Verification */}
                <div className="panel" style={{ padding: "20px", borderLeft: "4px solid var(--sky)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="ms" style={{ color: "#1a73e8" }}>verified_user</span>
                      <h4 style={{ margin: 0, fontSize: "16px" }}>Check Organizers</h4>
                    </div>
                    <span className="badge-verified">
                      {data.stats.verifiedOrganizers} / {data.stats.totalOrganizers} Checked
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--muted)", margin: "10px 0 16px" }}>
                    Keep volunteers safe by checking organizer accounts and IDs before approving them.
                  </p>
                  <button className="btn sm" onClick={() => { setUserSubTab("ORGANIZERS"); router.push("/admin?tab=users"); }}>
                    Check Organizers
                  </button>
                </div>

                {/* Alert 3: Disputes & Support */}
                <div className="panel" style={{ padding: "20px", borderLeft: "4px solid var(--lav)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="ms" style={{ color: "#6b46c1" }}>gavel</span>
                      <h4 style={{ margin: 0, fontSize: "16px" }}>Disputes & Support Queue</h4>
                    </div>
                    <span className="badge-st badge-draft">
                      {data.stats.activeDisputesCount} Disputes · {data.stats.overduePaymentsCount || 0} Overdue · {data.stats.openTicketsCount} Tickets
                    </span>
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--muted)", margin: "10px 0 16px" }}>
                    Help fix volunteer payment issues and reply to user support messages.
                  </p>
                  <button className="btn sm" onClick={() => router.push("/admin?tab=support")}>
                    Open Help Center
                  </button>
                </div>
              </div>

              {/* Recent Events Overview */}
              <div className="panel">
                <div className="ph">
                  <h2>Recent Events Overview</h2>
                  <button className="btn sm ghost" onClick={() => router.push("/admin?tab=events")}>
                    View All Events
                  </button>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Event Title</th>
                        <th>Organizer</th>
                        <th>Location</th>
                        <th>Crew Filled</th>
                        <th>Volunteer Pay Total</th>
                        <th>10% CrewHub Fee</th>
                        <th>Event Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.events.slice(0, 6).map((e) => (
                        <tr key={e.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              {e.posterUrl ? (
                                <img
                                  src={e.posterUrl}
                                  alt={e.title}
                                  style={{ width: "56px", height: "40px", borderRadius: "8px", objectFit: "cover", flexShrink: 0, border: "1px solid #e0e0ee" }}
                                />
                              ) : (
                                <div style={{ width: "56px", height: "40px", borderRadius: "8px", background: "#f0f0f8", display: "grid", placeItems: "center", flexShrink: 0, color: "var(--muted)" }}>
                                  <span className="ms" style={{ fontSize: "20px" }}>event</span>
                                </div>
                              )}
                              <div>
                                <b>{e.title}</b>
                                <div style={{ fontSize: "12px", color: "var(--muted)" }}>{e.category}</div>
                              </div>
                            </div>
                          </td>
                          <td>{e.organizerName}</td>
                          <td>{e.venue}, {e.city}</td>
                          <td>
                            <b>{e.confirmedCrew} / {e.totalVacancies} filled</b>
                          </td>
                          <td>₹{e.totalBudget.toLocaleString("en-IN")}</td>
                          <td>
                            <b>₹{e.platformFeeAmount.toLocaleString("en-IN")}</b>
                            <span className={`badge-pay badge-pay-${e.platformFeeStatus.toLowerCase()}`} style={{ marginLeft: "6px" }}>
                              {e.platformFeeStatus === "WAIVED" ? "NO FEE" : e.platformFeeStatus === "PENDING" ? "NOT PAID" : e.platformFeeStatus}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-st badge-${e.status.toLowerCase()}`}>
                              {e.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SAVED PAYMENTS & VOLUNTEER PAYOUTS */}
          {tab === "FEES" && (
            <div>
              <div className="org-crew-header">
                <div>
                  <h2>Saved Payments &amp; Volunteer Payouts</h2>
                  <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
                    Organizers pay volunteer wages + 10% fee when publishing an event. Admin pays all volunteers via UPI directly after check-out.
                  </p>
                </div>
              </div>

              {/* Financial Metrics Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "16px", margin: "20px 0" }}>
                <div className="panel" style={{ padding: "18px", background: "var(--lav)" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase" }}>Saved Payments (From Organizers)</span>
                  <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
                    ₹{(data.stats.totalEscrowCollected || 0).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="panel" style={{ padding: "18px", background: "var(--mint)" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase" }}>10% CrewHub Fee Collected</span>
                  <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
                    ₹{data.stats.totalRevenueCollected.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="panel" style={{ padding: "18px", background: "var(--butter)" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase" }}>Volunteer Pay Waiting</span>
                  <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
                    ₹{(data.stats.totalVolunteerPayoutsPending || 0).toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="panel" style={{ padding: "18px", background: "#fff" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", color: "var(--muted)" }}>Paid to Volunteers</span>
                  <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px", color: "var(--green)" }}>
                    ₹{(data.stats.totalVolunteerPayoutsPaid || 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Sub-tab Switcher */}
              <div className="capsule-filter-container" style={{ marginTop: "16px" }}>
                <div className="capsule-filter-label">
                  <span className="ms">category</span> Section:
                </div>
                <div className="capsule-pills-scroll">
                  <button
                    type="button"
                    className={`capsule-pill ${financeSubTab === "PAYOUTS" ? "active" : ""}`}
                    onClick={() => setFinanceSubTab("PAYOUTS")}
                  >
                    Pay Volunteers ({(data.workerPayouts || []).length})
                  </button>
                  <button
                    type="button"
                    className={`capsule-pill ${financeSubTab === "FEES" ? "active" : ""}`}
                    onClick={() => setFinanceSubTab("FEES")}
                  >
                    Saved Event Payments ({data.platformFees.length})
                  </button>
                </div>
              </div>

              {financeSubTab === "PAYOUTS" ? (
                <>
                  {/* Searchable Event Select */}
                  <EventSearchSelect
                    events={data.events.map((ev) => ({
                      id: ev.id,
                      title: ev.title,
                      city: ev.city,
                      venue: ev.venue,
                      badgeText: `${ev.confirmedCrew}/${ev.totalVacancies} crew`,
                    }))}
                    selectedEventId={selectedEventId}
                    onSelect={setSelectedEventId}
                  />

                  {/* Payout Status Filter */}
                  <div className="capsule-filter-container" style={{ marginTop: "12px" }}>
                    <div className="capsule-filter-label">
                      <span className="ms">filter_list</span> Payout Status:
                    </div>
                    <div className="capsule-pills-scroll">
                      {["ALL", "PENDING", "RECORDED", "CONFIRMED", "DISPUTED"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`capsule-pill ${payoutStatusFilter === st ? "active" : ""}`}
                          onClick={() => setPayoutStatusFilter(st)}
                        >
                          {st === "RECORDED" ? "Sent (Awaiting Confirm)" : st}
                        </button>
                      ))}
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <input
                        type="search"
                        className="inp sm"
                        placeholder="Search volunteer, UPI, phone..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ borderRadius: "999px", padding: "6px 14px", width: "240px" }}
                      />
                    </div>
                  </div>

                  {/* Volunteer Payouts Table */}
                  <div className="panel" style={{ marginTop: "16px" }}>
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Volunteer &amp; UPI ID</th>
                            <th>Event &amp; Pay Status</th>
                            <th>Role &amp; Wage</th>
                            <th>Attendance</th>
                            <th>Payout Status</th>
                            <th>UTR Reference</th>
                            <th>Admin Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredWorkerPayouts.map((p) => {
                            const effectiveUpi = p.workerUpi || `${p.workerPhone.replace(/[^0-9]/g, "")}@upi`;
                            const dl = getPaymentDeadlineStatus(p.deadlineAt, p.paymentStatus);

                            return (
                              <tr key={p.applicationId}>
                                <td>
                                  <b>{p.workerName}</b>
                                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                                    {p.workerPhone} · {p.workerEmail}
                                  </div>
                                  <div style={{ fontSize: "12px", color: "#4f46e5", fontWeight: 600, marginTop: "2px" }}>
                                    UPI: {effectiveUpi}
                                  </div>
                                </td>
                                <td>
                                  <b>{p.eventTitle}</b>
                                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>{p.organizerName}</div>
                                  <div style={{ marginTop: "4px" }}>
                                    <span className={`badge-pay badge-pay-${p.escrowStatus === "NONE" ? "pending" : p.escrowStatus.toLowerCase()}`}>
                                      {p.escrowStatus === "PAID" ? "Event Paid ✓" : p.escrowStatus === "WAIVED" ? "No Fee" : "Not Paid Yet"}
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <div>{p.jobName}</div>
                                  <b style={{ fontSize: "15px", color: "#111" }}>₹{p.wage.toLocaleString("en-IN")}</b>
                                </td>
                                <td>
                                  <span className={`badge-att badge-att-${p.attendanceStatus.toLowerCase()}`}>
                                    {p.attendanceStatus.replace(/_/g, " ")}
                                  </span>
                                  {p.deadlineAt && p.paymentStatus === "PENDING" && (
                                    <div style={{ fontSize: "11px", color: dl.color === "red" ? "#b91c1c" : "var(--muted)", marginTop: "3px", fontWeight: 600 }}>
                                      {dl.formattedLabel}
                                    </div>
                                  )}
                                </td>
                                <td>
                                  <span className={`badge-pay badge-pay-${p.paymentStatus.toLowerCase()}`}>
                                    {p.paymentStatus === "RECORDED" ? "Sent (Waiting Confirm)" : p.paymentStatus}
                                  </span>
                                  {p.disputeNote && (
                                    <div style={{ fontSize: "11px", color: "#b91c1c", marginTop: "3px" }}>{p.disputeNote}</div>
                                  )}
                                </td>
                                <td>
                                  {p.upiReference ? (
                                    <code style={{ fontSize: "12px", background: "#f0f0f8", padding: "3px 8px", borderRadius: "6px" }}>
                                      {p.upiReference}
                                    </code>
                                  ) : (
                                    <span style={{ color: "var(--muted)" }}>–</span>
                                  )}
                                </td>
                                <td>
                                  {p.paymentStatus === "PENDING" || p.paymentStatus === "DISPUTED" ? (
                                    <button
                                      type="button"
                                      className="btn sm"
                                      style={{
                                        padding: "6px 12px",
                                        fontSize: "12px",
                                        background: "#111",
                                        color: "#fff",
                                        borderRadius: "999px",
                                      }}
                                      onClick={() => {
                                        setPayoutModal({
                                          targetId: p.paymentId || p.applicationId,
                                          workerName: p.workerName,
                                          workerPhone: p.workerPhone,
                                          workerUpi: effectiveUpi,
                                          eventTitle: p.eventTitle,
                                          jobName: p.jobName,
                                          amount: p.wage,
                                          existingUtr: p.upiReference || "",
                                        });
                                        setPayoutUtrInput(p.upiReference || "");
                                        setPayoutError(null);
                                        setPayoutCopySuccess(false);
                                      }}
                                    >
                                      <span className="ms" style={{ fontSize: "14px" }}>qr_code_2</span>
                                      Pay Volunteer (UPI)
                                    </button>
                                  ) : p.paymentStatus === "RECORDED" ? (
                                    <button
                                      type="button"
                                      className="btn sm ghost"
                                      style={{ padding: "4px 10px", fontSize: "12px" }}
                                      onClick={() => {
                                        setPayoutModal({
                                          targetId: p.paymentId || p.applicationId,
                                          workerName: p.workerName,
                                          workerPhone: p.workerPhone,
                                          workerUpi: effectiveUpi,
                                          eventTitle: p.eventTitle,
                                          jobName: p.jobName,
                                          amount: p.wage,
                                          existingUtr: p.upiReference || "",
                                        });
                                        setPayoutUtrInput(p.upiReference || "");
                                        setPayoutError(null);
                                        setPayoutCopySuccess(false);
                                      }}
                                    >
                                      Update UTR
                                    </button>
                                  ) : (
                                    <span style={{ color: "var(--green)", fontSize: "12px", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "2px" }}>
                                      <span className="ms" style={{ fontSize: "15px" }}>check_circle</span> Settled
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          {filteredWorkerPayouts.length === 0 && (
                            <tr>
                              <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                                No volunteer payout records match the selected filter.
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
                  {/* Capsule Filter Strip */}
                  <div className="capsule-filter-container" style={{ marginTop: "12px" }}>
                    <div className="capsule-filter-label">
                      <span className="ms">filter_list</span> Payment Status:
                    </div>
                    <div className="capsule-pills-scroll">
                      {["ALL", "PENDING", "PAID", "WAIVED"].map((st) => (
                        <button
                          key={st}
                          className={`capsule-pill ${feeStatusFilter === st ? "active" : ""}`}
                          onClick={() => setFeeStatusFilter(st)}
                        >
                          {st === "PAID" ? "PAID" : st === "WAIVED" ? "FREE (NO FEE)" : st === "PENDING" ? "NOT PAID" : "ALL"}
                        </button>
                      ))}
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <input
                        type="search"
                        className="inp sm"
                        placeholder="Search by event or organizer..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ borderRadius: "999px", padding: "6px 14px", width: "240px" }}
                      />
                    </div>
                  </div>

                  {/* Organizer Saved Payments Table */}
                  <div className="panel" style={{ marginTop: "16px" }}>
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Event &amp; Category</th>
                            <th>Organizer Contact</th>
                            <th>Volunteer Pay (Saved)</th>
                            <th>10% CrewHub Fee</th>
                            <th>Total Paid by Organizer</th>
                            <th>Status</th>
                            <th>Receipt / UTR Reference</th>
                            <th>Admin Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFees.map((f) => {
                            const totalDeposit = f.baseAmount + f.feeAmount;
                            return (
                              <tr key={f.id}>
                                <td>
                                  <b>{f.eventTitle}</b>
                                </td>
                                <td>
                                  <b>{f.organizerName}</b>
                                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                                    {f.organizerPhone} · {f.organizerEmail}
                                  </div>
                                </td>
                                <td>₹{f.baseAmount.toLocaleString("en-IN")}</td>
                                <td>₹{f.feeAmount.toLocaleString("en-IN")}</td>
                                <td>
                                  <b style={{ fontSize: "15px" }}>₹{totalDeposit.toLocaleString("en-IN")}</b>
                                </td>
                                <td>
                                  <span className={`badge-pay badge-pay-${f.status.toLowerCase()}`}>
                                    {f.status === "PAID" ? "PAID" : f.status === "WAIVED" ? "NO FEE" : "NOT PAID"}
                                  </span>
                                </td>
                                <td>
                                  {f.receiptRef ? (
                                    <code style={{ fontSize: "12px", background: "#f0f0f8", padding: "3px 8px", borderRadius: "6px" }}>
                                      {f.receiptRef}
                                    </code>
                                  ) : (
                                    <span style={{ color: "var(--muted)" }}>Waiting for payment</span>
                                  )}
                                </td>
                                <td>
                                  <div className="action-btns-row">
                                    {f.status === "PENDING" && (
                                      <>
                                        <button
                                          className="btn sm"
                                          style={{ padding: "4px 10px", fontSize: "12px" }}
                                          onClick={() => handleVerifyFee(f.id, f.eventTitle, totalDeposit)}
                                        >
                                          Mark Paid
                                        </button>
                                        <button
                                          className="btn sm ghost"
                                          style={{ padding: "4px 8px", fontSize: "12px" }}
                                          onClick={() => handleWaiveFee(f.id, f.eventTitle)}
                                        >
                                          Make Free
                                        </button>
                                      </>
                                    )}
                                    {f.status === "PAID" && (
                                      <span style={{ color: "var(--green)", fontSize: "12px", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "2px" }}>
                                        <span className="ms" style={{ fontSize: "14px" }}>done</span> Paid
                                      </span>
                                    )}
                                    {f.status === "WAIVED" && (
                                      <span style={{ color: "var(--muted)", fontSize: "12px" }}>Free (No Fee)</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredFees.length === 0 && (
                            <tr>
                              <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                                No payment records match your search.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: LIVE ATTENDANCE & ON-FLOOR FULFILLMENT */}
          {tab === "ATTENDANCE" && (
            <div>
              <div className="org-crew-header">
                <div>
                  <h2>Live On-Site Crew Attendance</h2>
                  <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
                    Monitor real-time worker check-ins and check-outs across all event venues. Instant synchronization from organizer floor check-ins.
                  </p>
                </div>
              </div>

              {/* Searchable Event Select */}
              <EventSearchSelect
                events={data.events.map((ev) => ({
                  id: ev.id,
                  title: ev.title,
                  city: ev.city,
                  venue: ev.venue,
                  badgeText: `${ev.confirmedCrew}/${ev.totalVacancies} crew`,
                }))}
                selectedEventId={selectedEventId}
                onSelect={setSelectedEventId}
              />

              {/* Capsule Status Filter */}
              <div className="capsule-filter-container" style={{ marginTop: "12px" }}>
                <div className="capsule-filter-label">
                  <span className="ms">check_circle</span> Status:
                </div>
                <div className="capsule-pills-scroll">
                  {["ALL", "CHECKED_IN", "CHECKED_OUT", "ABSENT", "NOT_CHECKED_IN"].map((st) => (
                    <button
                      key={st}
                      className={`capsule-pill ${attendanceStatusFilter === st ? "active" : ""}`}
                      onClick={() => setAttendanceStatusFilter(st)}
                    >
                      {st.replace(/_/g, " ")}
                    </button>
                  ))}
                </div>
                <div style={{ marginLeft: "auto" }}>
                  <input
                    type="search"
                    className="inp sm"
                    placeholder="Search volunteer, event or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ borderRadius: "999px", padding: "6px 14px", width: "240px" }}
                  />
                </div>
              </div>

              {/* Attendance Stats Cards */}
              <div style={{ display: "flex", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
                <div className="capsule-stat-pill" style={{ background: "#e6f7ef", color: "#05944f" }}>
                  <span className="ms">how_to_reg</span>
                  <span>Currently Checked In: <b>{data.stats.checkedInToday}</b></span>
                </div>
                <div className="capsule-stat-pill" style={{ background: "#eaf1fb", color: "#1a73e8" }}>
                  <span className="ms">done_all</span>
                  <span>Checked Out: <b>{data.stats.checkedOutCount}</b></span>
                </div>
                <div className="capsule-stat-pill" style={{ background: "#fff", border: "1px solid var(--line)" }}>
                  <span className="ms">group</span>
                  <span>Total Confirmed Crew: <b>{data.stats.totalConfirmedAssignments}</b></span>
                </div>
              </div>

              {/* Attendance Table */}
              <div className="panel" style={{ marginTop: "16px" }}>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Volunteer Details</th>
                        <th>Event & Location</th>
                        <th>Organizer</th>
                        <th>Role & Wage</th>
                        <th>Status</th>
                        <th>Check-in Time</th>
                        <th>Check-out Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAttendance.map((a) => {
                        const inTime = a.checkInAt
                          ? new Date(a.checkInAt).toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "numeric",
                              hour12: true,
                            })
                          : "–";
                        const outTime = a.checkOutAt
                          ? new Date(a.checkOutAt).toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "numeric",
                              hour12: true,
                            })
                          : "–";

                        return (
                          <tr key={a.applicationId}>
                            <td>
                              <b>{a.workerName}</b>
                              <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                                {a.workerPhone} · {a.workerEmail}
                              </div>
                            </td>
                            <td>
                              <b>{a.eventTitle}</b>
                              <div style={{ fontSize: "12px", color: "var(--muted)" }}>{a.eventCity}</div>
                            </td>
                            <td>{a.organizerName}</td>
                            <td>
                              <b>{a.jobName}</b> (₹{a.wage})
                            </td>
                            <td>
                              <span className={`badge-att badge-att-${a.status.toLowerCase()}`}>
                                {a.status.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td>{inTime}</td>
                            <td>{outTime}</td>
                          </tr>
                        );
                      })}
                      {filteredAttendance.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                            No attendance records match the selected criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MANAGE EVENTS */}
          {tab === "EVENTS" && (
            <div>
              <div className="org-crew-header">
                <div>
                  <h2>Manage All Events</h2>
                  <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
                    Check all events posted by organizers, review crew spots, or pause unsafe events.
                  </p>
                </div>
              </div>

              {/* Capsule Filter Strip */}
              <div className="capsule-filter-container" style={{ marginTop: "16px" }}>
                <div className="capsule-filter-label">
                  <span className="ms">filter_list</span> Status:
                </div>
                <div className="capsule-pills-scroll">
                  {["ALL", "PUBLISHED", "DRAFT", "SUSPENDED", "COMPLETED"].map((st) => (
                    <button
                      key={st}
                      className={`capsule-pill ${eventStatusFilter === st ? "active" : ""}`}
                      onClick={() => setEventStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <div style={{ marginLeft: "auto" }}>
                  <input
                    type="search"
                    className="inp sm"
                    placeholder="Search by event, venue or organizer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ borderRadius: "999px", padding: "6px 14px", width: "240px" }}
                  />
                </div>
              </div>

              {/* Events Table */}
              <div className="panel" style={{ marginTop: "16px" }}>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Event Title</th>
                        <th>Organizer</th>
                        <th>Venue & City</th>
                        <th>Event Date</th>
                        <th>Staffing Filled</th>
                        <th>Total Wages</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEvents.map((e) => (
                        <tr key={e.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              {e.posterUrl ? (
                                <img
                                  src={e.posterUrl}
                                  alt={e.title}
                                  style={{ width: "56px", height: "40px", borderRadius: "8px", objectFit: "cover", flexShrink: 0, border: "1px solid #e0e0ee" }}
                                />
                              ) : (
                                <div style={{ width: "56px", height: "40px", borderRadius: "8px", background: "#f0f0f8", display: "grid", placeItems: "center", flexShrink: 0, color: "var(--muted)" }}>
                                  <span className="ms" style={{ fontSize: "20px" }}>event</span>
                                </div>
                              )}
                              <div>
                                <b>{e.title}</b>
                                <div style={{ fontSize: "12px", color: "var(--muted)" }}>{e.category}</div>
                                {e.suspendedReason && (
                                  <div style={{ fontSize: "11px", color: "var(--red)", marginTop: "2px" }}>
                                    Suspended: {e.suspendedReason}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <b>{e.organizerName}</b>
                            <div style={{ fontSize: "12px", color: "var(--muted)" }}>{e.organizerEmail}</div>
                          </td>
                          <td>{e.venue}, {e.city}</td>
                          <td>{new Date(e.startsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td>
                            <b>{e.confirmedCrew} / {e.totalVacancies}</b>
                          </td>
                          <td>₹{e.totalBudget.toLocaleString("en-IN")}</td>
                          <td>
                            <span className={`badge-st badge-${e.status.toLowerCase()}`}>
                              {e.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-btns-row">
                              {e.status === "DRAFT" && (
                                <button
                                  className="btn sm"
                                  style={{ padding: "4px 10px", fontSize: "12px" }}
                                  onClick={() => handleEventStatusAction(e.id, e.title, "PUBLISHED")}
                                >
                                  Publish
                                </button>
                              )}
                              {e.status === "PUBLISHED" && (
                                <>
                                  <button
                                    className="btn sm ghost"
                                    style={{ padding: "4px 8px", fontSize: "12px" }}
                                    onClick={() => handleEventStatusAction(e.id, e.title, "COMPLETED")}
                                  >
                                    Complete
                                  </button>
                                  <button
                                    className="btn-text-del"
                                    onClick={() => handleEventStatusAction(e.id, e.title, "SUSPENDED")}
                                  >
                                    Suspend
                                  </button>
                                </>
                              )}
                              {e.status === "SUSPENDED" && (
                                <button
                                  className="btn sm"
                                  style={{ padding: "4px 10px", fontSize: "12px" }}
                                  onClick={() => handleEventStatusAction(e.id, e.title, "PUBLISHED")}
                                >
                                  Reinstate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredEvents.length === 0 && (
                        <tr>
                          <td colSpan={8} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                            No events match the selected criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MANAGE USERS */}
          {tab === "USERS" && (
            <div>
              <div className="org-crew-header">
                <div>
                  <h2>Manage Users &amp; Check Organizers</h2>
                  <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
                    Approve trusted organizers and pause accounts that break the rules.
                  </p>
                </div>
              </div>

              {/* Subtabs for Organizers vs Volunteers */}
              <div className="capsule-filter-container" style={{ marginTop: "16px" }}>
                <div className="capsule-pills-scroll">
                  <button
                    className={`capsule-pill ${userSubTab === "ORGANIZERS" ? "active" : ""}`}
                    onClick={() => { setUserSubTab("ORGANIZERS"); setSearchQuery(""); }}
                  >
                    Event Organizers ({data.organizers.length})
                  </button>
                  <button
                    className={`capsule-pill ${userSubTab === "VOLUNTEERS" ? "active" : ""}`}
                    onClick={() => { setUserSubTab("VOLUNTEERS"); setSearchQuery(""); }}
                  >
                    Registered Volunteers ({data.volunteers.length})
                  </button>
                </div>
                <div style={{ marginLeft: "auto" }}>
                  <input
                    type="search"
                    className="inp sm"
                    placeholder={`Search ${userSubTab.toLowerCase()}...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ borderRadius: "999px", padding: "6px 14px", width: "240px" }}
                  />
                </div>
              </div>

              {userSubTab === "ORGANIZERS" ? (
                <div className="panel" style={{ marginTop: "16px" }}>
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Organization & Contact</th>
                          <th>Owner Name</th>
                          <th>Events Hosted</th>
                          <th>Payment Discipline</th>
                          <th>Total Fees Paid</th>
                          <th>Fees Pending</th>
                          <th>Verified Badge</th>
                          <th>Account Status</th>
                          <th>Admin Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrganizers.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserProfile({ kind: "ORGANIZER", id: o.id })}
                                  title="Click to inspect full organizer profile"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    background: "none",
                                    border: "none",
                                    padding: 0,
                                    margin: 0,
                                    cursor: "pointer",
                                    textAlign: "left",
                                    font: "inherit",
                                    color: "inherit",
                                  }}
                                >
                                  {o.logoUrl ? (
                                    <img
                                      src={o.logoUrl}
                                      alt={o.orgName}
                                      style={{
                                        width: "38px",
                                        height: "32px",
                                        borderRadius: "8px",
                                        objectFit: "cover",
                                        border: "1px solid var(--line)",
                                        flexShrink: 0,
                                      }}
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        width: "38px",
                                        height: "32px",
                                        borderRadius: "8px",
                                        background: "#111",
                                        color: "#fff",
                                        display: "grid",
                                        placeItems: "center",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {o.orgName
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .map((w) => w[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase() || "OR"}
                                    </div>
                                  )}
                                </button>
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedUserProfile({ kind: "ORGANIZER", id: o.id })}
                                    title="View full organizer profile"
                                    style={{
                                      background: "none",
                                      border: "none",
                                      padding: 0,
                                      margin: 0,
                                      cursor: "pointer",
                                      textAlign: "left",
                                      font: "inherit",
                                      color: "#111",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                    }}
                                  >
                                    <b style={{ textDecoration: "underline", textDecorationColor: "#d4d4e4", textUnderlineOffset: "3px" }}>
                                      {o.orgName}
                                    </b>
                                    <span className="ms" style={{ fontSize: "14px", color: "var(--muted)" }}>open_in_new</span>
                                  </button>
                                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                                    {o.phone} · {o.email}
                                  </div>
                                  {o.upi && (
                                    <div style={{ fontSize: "11.5px", color: "#334155", marginTop: "2px" }}>
                                      UPI: <code style={{ fontWeight: 600 }}>{o.upi}</code>
                                    </div>
                                  )}
                                  {(o.website || o.instagram || o.facebook || o.linkedin || o.otherSocial) && (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "4px", fontSize: "11px" }}>
                                      {o.website && <a href={o.website} target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)", fontWeight: 600 }}>Website</a>}
                                      {o.instagram && <a href={o.instagram} target="_blank" rel="noopener noreferrer" style={{ color: "#c026d3", fontWeight: 600 }}>Instagram</a>}
                                      {o.facebook && <a href={o.facebook} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", fontWeight: 600 }}>Facebook</a>}
                                      {o.linkedin && <a href={o.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: "#0369a1", fontWeight: 600 }}>LinkedIn</a>}
                                      {o.otherSocial && <a href={o.otherSocial} target="_blank" rel="noopener noreferrer" style={{ color: "#334155", fontWeight: 600 }}>Other</a>}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>{o.name}</td>
                            <td><b>{o.eventsCount} events</b></td>
                            <td>
                              {o.overduePaymentsCount >= 2 ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#fff1f0",
                                    color: "#cf1322",
                                    border: "1px solid #ffa39e",
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span className="ms" style={{ fontSize: "13px" }}>report</span>
                                  {o.overduePaymentsCount} Overdue (Auto-Suspended)
                                </span>
                              ) : o.overduePaymentsCount === 1 ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#fffbe6",
                                    color: "#d48806",
                                    border: "1px solid #ffe58f",
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span className="ms" style={{ fontSize: "13px" }}>warning</span>
                                  1 Overdue (Restricted)
                                </span>
                              ) : (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#f6ffed",
                                    color: "#389e0d",
                                    border: "1px solid #b7eb8f",
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span className="ms" style={{ fontSize: "13px" }}>check_circle</span>
                                  Good Standing
                                </span>
                              )}
                            </td>
                            <td>₹{o.totalFeesPaid.toLocaleString("en-IN")}</td>
                            <td>
                              {o.totalFeesOwed > 0 ? (
                                <span style={{ color: "#b57c00", fontWeight: 600 }}>
                                  ₹{o.totalFeesOwed.toLocaleString("en-IN")}
                                </span>
                              ) : (
                                <span style={{ color: "var(--muted)" }}>₹0</span>
                              )}
                            </td>
                            <td>
                              {o.verified ? (
                                <span className="badge-verified">
                                  <span className="ms" style={{ fontSize: "13px" }}>verified</span> Verified
                                </span>
                              ) : (
                                <span style={{ fontSize: "12px", color: "var(--muted)" }}>Unverified</span>
                              )}
                            </td>
                            <td>
                              <span className={`badge-st ${o.status === "ACTIVE" ? "badge-published" : "badge-cancelled"}`}>
                                {o.status}
                              </span>
                            </td>
                            <td>
                              <div className="action-btns-row">
                                <button
                                  className={`btn sm ${o.verified ? "ghost" : ""}`}
                                  style={{ padding: "4px 10px", fontSize: "12px" }}
                                  onClick={() => handleToggleOrganizerVerification(o.id, o.verified)}
                                >
                                  {o.verified ? "Revoke Badge" : "Grant Verified"}
                                </button>
                                <button
                                  className="btn sm"
                                  style={{
                                    padding: "4px 10px",
                                    fontSize: "12px",
                                    background: o.status === "ACTIVE" ? "#fff1f0" : "#e6f7ef",
                                    color: o.status === "ACTIVE" ? "#cf1322" : "#05944f",
                                    border: `1px solid ${o.status === "ACTIVE" ? "#ffa39e" : "#a3e0c0"}`,
                                    borderRadius: "999px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                  onClick={() =>
                                    handleToggleUserAccountStatus(
                                      o.id,
                                      o.orgName,
                                      o.status,
                                      o.overduePaymentsCount > 0 ? `${o.overduePaymentsCount} overdue worker payments` : undefined
                                    )
                                  }
                                >
                                  {o.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="panel" style={{ marginTop: "16px" }}>
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Volunteer Name</th>
                          <th>Contact Details</th>
                          <th>City & Skills</th>
                          <th>Applications</th>
                          <th>Confirmed Shifts</th>
                          <th>Cancellations</th>
                          <th>Attendance Rate</th>
                          <th>Account Status</th>
                          <th>Admin Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVolunteers.map((v) => (
                          <tr key={v.id}>
                            <td>
                              <button
                                type="button"
                                onClick={() => setSelectedUserProfile({ kind: "VOLUNTEER", id: v.id })}
                                title="Click to inspect full volunteer profile"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "10px",
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  margin: 0,
                                  cursor: "pointer",
                                  textAlign: "left",
                                  font: "inherit",
                                  color: "#111",
                                }}
                              >
                                <div
                                  style={{
                                    width: "38px",
                                    height: "32px",
                                    borderRadius: "8px",
                                    background: "#111",
                                    color: "#fff",
                                    display: "grid",
                                    placeItems: "center",
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    flexShrink: 0,
                                  }}
                                >
                                  {v.name
                                    .split(/\s+/)
                                    .filter(Boolean)
                                    .map((w) => w[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase() || "VO"}
                                </div>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                  <b style={{ textDecoration: "underline", textDecorationColor: "#d4d4e4", textUnderlineOffset: "3px" }}>
                                    {v.name}
                                  </b>
                                  <span className="ms" style={{ fontSize: "14px", color: "var(--muted)" }}>open_in_new</span>
                                </span>
                              </button>
                            </td>
                            <td>
                              <div>{v.phone}</div>
                              <div style={{ fontSize: "12px", color: "var(--muted)" }}>{v.email}</div>
                            </td>
                            <td>
                              <div>{v.city}</div>
                              <div className="org-worker-skills">
                                {v.skills.slice(0, 3).map((sk) => (
                                  <span key={sk} className="skill-mini-tag">{sk}</span>
                                ))}
                              </div>
                            </td>
                            <td>{v.totalApplications}</td>
                            <td><b>{v.confirmedAssignments}</b></td>
                            <td>
                              {v.cancelledCount >= 5 ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#fff1f0",
                                    color: "#cf1322",
                                    border: "1px solid #ffa39e",
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span className="ms" style={{ fontSize: "13px" }}>block</span>
                                  {v.cancelledCount}/5 Limit Exceeded
                                </span>
                              ) : v.cancelledCount >= 3 ? (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    background: "#fffbe6",
                                    color: "#d48806",
                                    border: "1px solid #ffe58f",
                                    padding: "2px 8px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span className="ms" style={{ fontSize: "13px" }}>warning</span>
                                  {v.cancelledCount}/5 Warning
                                </span>
                              ) : (
                                <span style={{ fontSize: "12px", color: "var(--muted)" }}>
                                  {v.cancelledCount || 0} / 5
                                </span>
                              )}
                            </td>
                            <td>
                              <span style={{ fontWeight: 600, color: v.attendanceRate >= 80 ? "var(--green)" : "var(--red)" }}>
                                {v.attendanceRate}%
                              </span>
                            </td>
                            <td>
                              <span className={`badge-st ${v.status === "ACTIVE" ? "badge-published" : "badge-cancelled"}`}>
                                {v.status}
                              </span>
                            </td>
                            <td>
                              <button
                                className="btn sm"
                                style={{
                                  padding: "4px 10px",
                                  fontSize: "12px",
                                  background: v.status === "ACTIVE" ? "#fff1f0" : "#e6f7ef",
                                  color: v.status === "ACTIVE" ? "#cf1322" : "#05944f",
                                  border: `1px solid ${v.status === "ACTIVE" ? "#ffa39e" : "#a3e0c0"}`,
                                  borderRadius: "999px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                                onClick={() =>
                                  handleToggleUserAccountStatus(
                                    v.id,
                                    v.name,
                                    v.status,
                                    v.cancelledCount >= 3 ? `${v.cancelledCount} event cancellations` : undefined
                                  )
                                }
                              >
                                {v.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: HELP & DISPUTES */}
          {tab === "DISPUTES" && (
            <div>
              <div className="org-crew-header">
                <div>
                  <h2>Payment Help &amp; Support Messages</h2>
                  <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
                    Help volunteers with payment issues, check UPI transfers, and answer user questions.
                  </p>
                </div>
              </div>

              {/* Section 0: Late Volunteer Payments */}
              <div className="panel" style={{ marginTop: "16px" }}>
                <div className="ph" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <h2>Volunteer Payments Past 24 Hours ({data.overduePayments?.length || 0})</h2>
                    <span style={{ fontSize: "13px", color: "var(--muted)" }}>
                      Checked-out volunteers still waiting for Admin UPI payment after 24 hours
                    </span>
                  </div>
                  {data.overduePayments && data.overduePayments.length > 0 && (
                    <span style={{ background: "#fee2e2", color: "#b91c1c", fontSize: "12px", fontWeight: 700, padding: "3px 10px", borderRadius: "999px" }}>
                      Pay Now
                    </span>
                  )}
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>Volunteer &amp; UPI</th>
                        <th>Organizer</th>
                        <th>Pay Due</th>
                        <th>Time Late</th>
                        <th>UTR Ref</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.overduePayments || []).map((o) => {
                        const effectiveUpi = o.workerUpi || `${o.workerPhone.replace(/[^0-9]/g, "")}@upi`;
                        return (
                          <tr key={o.id}>
                            <td><b>{o.eventTitle}</b></td>
                            <td>
                              <b>{o.workerName}</b>
                              <div style={{ fontSize: "12px", color: "#4f46e5" }}>
                                UPI: {effectiveUpi}
                              </div>
                            </td>
                            <td>
                              <b>{o.organizerName}</b>
                              <div style={{ fontSize: "12px", color: "var(--muted)" }}>{o.organizerEmail}</div>
                            </td>
                            <td><b style={{ color: "#b91c1c" }}>₹{o.amount.toLocaleString("en-IN")}</b></td>
                            <td>
                              <span style={{ color: "#b91c1c", fontWeight: 700, fontSize: "12px", background: "#fee2e2", padding: "2px 8px", borderRadius: "999px" }}>
                                {o.hoursOverdue}h overdue
                              </span>
                            </td>
                            <td>
                              {o.upiReference ? (
                                <code style={{ fontSize: "12px", background: "#f0f0f8", padding: "2px 6px", borderRadius: "4px" }}>
                                  {o.upiReference}
                                </code>
                              ) : (
                                <span style={{ color: "var(--muted)" }}>–</span>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn sm"
                                style={{ padding: "4px 10px", fontSize: "12px", borderRadius: "999px", background: "#111", color: "#fff" }}
                                onClick={() => {
                                  setPayoutModal({
                                    targetId: o.paymentId,
                                    workerName: o.workerName,
                                    workerPhone: o.workerPhone,
                                    workerUpi: effectiveUpi,
                                    eventTitle: o.eventTitle,
                                    jobName: "Event Crew",
                                    amount: o.amount,
                                    existingUtr: o.upiReference || "",
                                  });
                                  setPayoutUtrInput(o.upiReference || "");
                                  setPayoutError(null);
                                  setPayoutCopySuccess(false);
                                }}
                              >
                                Pay via UPI
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {(!data.overduePayments || data.overduePayments.length === 0) && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "32px", color: "var(--muted)" }}>
                            No late volunteer payments. All checked-out crew were paid within 24 hours.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 1: Payment Disputes */}
              <div className="panel" style={{ marginTop: "16px" }}>
                <div className="ph">
                  <h2>Volunteer Payout Disputes ({data.disputes.length})</h2>
                  <span style={{ fontSize: "13px", color: "var(--muted)" }}>
                    Verify Admin UPI payout UTRs and confirm volunteer receipt disputes
                  </span>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>Volunteer</th>
                        <th>Organizer</th>
                        <th>Wages Due</th>
                        <th>Dispute Reason</th>
                        <th>UTR Recorded</th>
                        <th>Status</th>
                        <th>Resolution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.disputes.map((d) => (
                        <tr key={d.id}>
                          <td><b>{d.eventTitle}</b></td>
                          <td>
                            <b>{d.workerName}</b>
                            <div style={{ fontSize: "12px", color: "var(--muted)" }}>{d.workerPhone}</div>
                          </td>
                          <td>
                            <b>{d.organizerName}</b>
                            <div style={{ fontSize: "12px", color: "var(--muted)" }}>{d.organizerEmail}</div>
                          </td>
                          <td><b>₹{d.amount.toLocaleString("en-IN")}</b></td>
                          <td>
                            <span style={{ color: "var(--red)", fontSize: "13px" }}>
                              {d.disputeNote || "Worker reported payment not received"}
                            </span>
                          </td>
                          <td>
                            {d.upiReference ? (
                              <code style={{ fontSize: "12px", background: "#f0f0f8", padding: "2px 6px", borderRadius: "4px" }}>
                                {d.upiReference}
                              </code>
                            ) : (
                              <span style={{ color: "var(--muted)" }}>None provided</span>
                            )}
                          </td>
                          <td>
                            <span className="badge-st badge-cancelled">
                              {d.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn sm"
                              style={{ padding: "4px 10px", fontSize: "12px" }}
                              onClick={() => handleResolveDispute(d.paymentId, d.workerName, d.amount)}
                            >
                              Resolve Dispute
                            </button>
                          </td>
                        </tr>
                      ))}
                      {data.disputes.length === 0 && (
                        <tr>
                          <td colSpan={8} style={{ textAlign: "center", padding: "32px", color: "var(--muted)" }}>
                            No active payment disputes. All volunteer payouts settled smoothly.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 2: Support Tickets */}
              <div className="panel" style={{ marginTop: "24px" }}>
                <div className="ph">
                  <h2>Platform Inquiries & Support Tickets ({data.supportTickets.length})</h2>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Subject</th>
                        <th>Message</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.supportTickets.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <b>{t.userName}</b>
                            <div style={{ fontSize: "12px", color: "var(--muted)" }}>{t.userEmail}</div>
                          </td>
                          <td>
                            <span className="skill-mini-tag">{t.userRole}</span>
                          </td>
                          <td><b>{t.subject}</b></td>
                          <td style={{ maxWidth: "300px" }}>{t.message}</td>
                          <td>{new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                          <td>
                            <span className={`badge-st ${t.status === "RESOLVED" ? "badge-published" : t.status === "OPEN" ? "badge-cancelled" : "badge-draft"}`}>
                              {t.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-btns-row">
                              {t.status !== "RESOLVED" && (
                                <button
                                  className="btn sm"
                                  style={{ padding: "4px 10px", fontSize: "12px" }}
                                  onClick={() => handleResolveTicket(t.id, "RESOLVED")}
                                >
                                  Resolve
                                </button>
                              )}
                              {t.status === "OPEN" && (
                                <button
                                  className="btn sm ghost"
                                  style={{ padding: "4px 8px", fontSize: "12px" }}
                                  onClick={() => handleResolveTicket(t.id, "IN_PROGRESS")}
                                >
                                  In Progress
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {data.supportTickets.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ textAlign: "center", padding: "32px", color: "var(--muted)" }}>
                            No support tickets submitted yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Admin Volunteer UPI Payout Modal */}
      {payoutModal && (() => {
        const upiPayload = generateUpiPayload({
          payeeUpi: payoutModal.workerUpi,
          payeeName: payoutModal.workerName,
          amount: payoutModal.amount,
          transactionNote: `CrewHub Payout - ${payoutModal.jobName.slice(0, 18)}`,
        });
        const qrUrl = getUpiQrCodeUrl(upiPayload, 200);
        const links = getUpiDeepLinks(upiPayload);

        return (
          <div className="modal-backdrop" onClick={() => setPayoutModal(null)}>
            <div className="modal-box" style={{ maxWidth: "480px", maxHeight: "calc(100vh - 32px)", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "19px" }}>Pay Volunteer via UPI</h3>
                  <span style={{ fontSize: "12px", color: "#05944f", fontWeight: 600 }}>
                    Paid from Saved Event Money · 100% to Volunteer
                  </span>
                </div>
                <button type="button" onClick={() => setPayoutModal(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#999" }}>
                  <span className="ms">close</span>
                </button>
              </div>

              <div style={{ background: "#f8f9ff", border: "1px solid #e0e7ff", borderRadius: "14px", padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div>
                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>Volunteer & Role</div>
                  <div style={{ fontWeight: 700, fontSize: "15px" }}>{payoutModal.workerName}</div>
                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>{payoutModal.jobName} · {payoutModal.eventTitle}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "12px", color: "var(--muted)" }}>Payout Amount</div>
                  <div style={{ fontSize: "22px", fontWeight: 800 }}>₹{payoutModal.amount.toLocaleString("en-IN")}</div>
                </div>
              </div>

              <div style={{ textAlign: "center", margin: "12px 0" }}>
                <div style={{ display: "inline-block", padding: "8px", background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrUrl} alt="Volunteer UPI QR" width={185} height={185} style={{ display: "block", borderRadius: "8px" }} />
                </div>
                <div style={{ fontSize: "12px", color: "var(--muted)", marginTop: "6px" }}>
                  Scan with GPay, PhonePe, Paytm or BHIM · <a href={links.standard} style={{ color: "var(--blue)", fontWeight: 600 }}>Open in UPI App</a>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#f1f5f9", borderRadius: "12px", padding: "8px 14px", marginBottom: "14px" }}>
                <div>
                  <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>Volunteer UPI ID</span>
                  <div style={{ fontSize: "13px", fontWeight: 600, fontFamily: "monospace" }}>{payoutModal.workerUpi}</div>
                </div>
                <button
                  type="button"
                  className="btn sm ghost"
                  style={{ padding: "4px 10px", fontSize: "12px" }}
                  onClick={() => {
                    navigator.clipboard?.writeText(payoutModal.workerUpi);
                    setPayoutCopySuccess(true);
                    setTimeout(() => setPayoutCopySuccess(false), 2000);
                  }}
                >
                  {payoutCopySuccess ? "Copied!" : "Copy"}
                </button>
              </div>

              <form onSubmit={handleSubmitAdminPayout}>
                <div style={{ marginBottom: "14px" }}>
                  <label style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                    <span>12-Digit UPI Transaction ID / UTR *</span>
                    <button
                      type="button"
                      style={{ background: "none", border: "none", color: "var(--blue)", fontSize: "12px", cursor: "pointer", textDecoration: "underline" }}
                      onClick={() => setPayoutUtrInput(`ADM-${Date.now().toString().slice(-8)}`)}
                    >
                      Autofill Demo UTR
                    </button>
                  </label>
                  <input
                    type="text"
                    className="inp"
                    placeholder="e.g. 402819283741"
                    value={payoutUtrInput}
                    onChange={(e) => setPayoutUtrInput(e.target.value)}
                    autoFocus
                  />
                </div>

                {payoutError && (
                  <div style={{ color: "var(--red)", fontSize: "12px", fontWeight: 600, marginBottom: "12px" }}>
                    {payoutError}
                  </div>
                )}

                <div className="modal-actions">
                  <button type="button" className="btn sm ghost" onClick={() => setPayoutModal(null)} disabled={payoutSubmitting}>
                    Cancel
                  </button>
                  <button type="submit" className="btn sm" disabled={payoutSubmitting}>
                    {payoutSubmitting ? "Recording..." : "Confirm Payout & Notify Volunteer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Organizer Profile Inspector Modal */}
      {inspectedOrganizer && (
        <div className="modal-backdrop" onClick={() => setSelectedUserProfile(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: "560px", maxHeight: "calc(100vh - 32px)", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
                {inspectedOrganizer.logoUrl ? (
                  <img
                    src={inspectedOrganizer.logoUrl}
                    alt={inspectedOrganizer.orgName}
                    style={{
                      width: "64px",
                      height: "52px",
                      borderRadius: "10px",
                      objectFit: "cover",
                      border: "1px solid var(--line)",
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "64px",
                      height: "52px",
                      borderRadius: "10px",
                      background: "#111",
                      color: "#fff",
                      display: "grid",
                      placeItems: "center",
                      fontSize: "18px",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {inspectedOrganizer.orgName
                      .split(/\s+/)
                      .filter(Boolean)
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "OR"}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: "19px" }}>{inspectedOrganizer.orgName}</h3>
                    {inspectedOrganizer.verified ? (
                      <span className="badge-verified">
                        <span className="ms" style={{ fontSize: "13px" }}>verified</span> Verified
                      </span>
                    ) : (
                      <span className="badge-pay badge-pay-pending">Unverified</span>
                    )}
                    <span className={`badge-st ${inspectedOrganizer.status === "ACTIVE" ? "badge-published" : "badge-cancelled"}`}>
                      {inspectedOrganizer.status}
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>
                    Owner: <b>{inspectedOrganizer.name}</b> · Joined {new Date(inspectedOrganizer.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserProfile(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#888" }}
                aria-label="Close organizer profile"
              >
                <span className="ms">close</span>
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
                gap: "10px",
                background: "#f8f9fc",
                border: "1px solid var(--line)",
                borderRadius: "14px",
                padding: "14px 16px",
                marginBottom: "14px",
                fontSize: "13px",
              }}
            >
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Email</div>
                <div style={{ fontWeight: 600, wordBreak: "break-word" }}>{inspectedOrganizer.email}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Private Mobile</div>
                <div style={{ fontWeight: 600 }}>{inspectedOrganizer.phone || "–"}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Organizer UPI ID</div>
                <div style={{ fontWeight: 600, fontFamily: "monospace" }}>{inspectedOrganizer.upi || "Not added"}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Events &amp; Payments</div>
                <div style={{ fontWeight: 600 }}>
                  {inspectedOrganizer.eventsCount} events · Paid ₹{inspectedOrganizer.totalFeesPaid.toLocaleString("en-IN")}
                  {inspectedOrganizer.totalFeesOwed > 0 ? ` · Due ₹${inspectedOrganizer.totalFeesOwed.toLocaleString("en-IN")}` : ""}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "6px" }}>
                Website &amp; Social Links
              </div>
              {inspectedOrganizer.website ||
              inspectedOrganizer.instagram ||
              inspectedOrganizer.facebook ||
              inspectedOrganizer.linkedin ||
              inspectedOrganizer.otherSocial ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {inspectedOrganizer.website && (
                    <a href={inspectedOrganizer.website} target="_blank" rel="noopener noreferrer" className="btn sm ghost" style={{ textDecoration: "none" }}>
                      <span className="ms" style={{ fontSize: "15px" }}>language</span> Website
                    </a>
                  )}
                  {inspectedOrganizer.instagram && (
                    <a href={inspectedOrganizer.instagram} target="_blank" rel="noopener noreferrer" className="btn sm ghost" style={{ textDecoration: "none" }}>
                      <span className="ms" style={{ fontSize: "15px" }}>photo_camera</span> Instagram
                    </a>
                  )}
                  {inspectedOrganizer.facebook && (
                    <a href={inspectedOrganizer.facebook} target="_blank" rel="noopener noreferrer" className="btn sm ghost" style={{ textDecoration: "none" }}>
                      <span className="ms" style={{ fontSize: "15px" }}>thumb_up</span> Facebook
                    </a>
                  )}
                  {inspectedOrganizer.linkedin && (
                    <a href={inspectedOrganizer.linkedin} target="_blank" rel="noopener noreferrer" className="btn sm ghost" style={{ textDecoration: "none" }}>
                      <span className="ms" style={{ fontSize: "15px" }}>work</span> LinkedIn
                    </a>
                  )}
                  {inspectedOrganizer.otherSocial && (
                    <a href={inspectedOrganizer.otherSocial} target="_blank" rel="noopener noreferrer" className="btn sm ghost" style={{ textDecoration: "none" }}>
                      <span className="ms" style={{ fontSize: "15px" }}>link</span> Social Link
                    </a>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: "13px", color: "var(--muted)" }}>No website or social links added yet.</div>
              )}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "6px" }}>
                About Organization &amp; Events
              </div>
              <div
                style={{
                  background: "#f8f9fc",
                  border: "1px solid var(--line)",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  fontSize: "13.5px",
                  lineHeight: 1.55,
                  color: inspectedOrganizer.description ? "#1e293b" : "var(--muted)",
                  whiteSpace: "pre-line",
                  maxHeight: "180px",
                  overflowY: "auto",
                }}
              >
                {inspectedOrganizer.description || "No organization description added yet."}
              </div>
            </div>

            <div className="modal-actions" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={`btn sm ${inspectedOrganizer.verified ? "ghost" : ""}`}
                  onClick={() => handleToggleOrganizerVerification(inspectedOrganizer.id, inspectedOrganizer.verified)}
                >
                  {inspectedOrganizer.verified ? "Revoke Badge" : "Grant Verified"}
                </button>
                <button
                  type="button"
                  className="btn sm"
                  style={{
                    background: inspectedOrganizer.status === "ACTIVE" ? "#fff1f0" : "#e6f7ef",
                    color: inspectedOrganizer.status === "ACTIVE" ? "#cf1322" : "#05944f",
                    border: `1px solid ${inspectedOrganizer.status === "ACTIVE" ? "#ffa39e" : "#a3e0c0"}`,
                  }}
                  onClick={() =>
                    handleToggleUserAccountStatus(
                      inspectedOrganizer.id,
                      inspectedOrganizer.orgName,
                      inspectedOrganizer.status,
                      inspectedOrganizer.overduePaymentsCount > 0 ? `${inspectedOrganizer.overduePaymentsCount} overdue worker payments` : undefined
                    )
                  }
                >
                  {inspectedOrganizer.status === "ACTIVE" ? "Suspend Account" : "Reactivate Account"}
                </button>
              </div>
              <button type="button" className="btn sm ghost" onClick={() => setSelectedUserProfile(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Volunteer Profile Inspector Modal */}
      {inspectedVolunteer && (
        <div className="modal-backdrop" onClick={() => setSelectedUserProfile(null)}>
          <div
            className="modal-box"
            style={{ maxWidth: "560px", maxHeight: "calc(100vh - 32px)", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0 }}>
                <div
                  style={{
                    width: "64px",
                    height: "52px",
                    borderRadius: "10px",
                    background: "#111",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "18px",
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {inspectedVolunteer.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase() || "VO"}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: "19px" }}>{inspectedVolunteer.name}</h3>
                    <span className={`badge-st ${inspectedVolunteer.status === "ACTIVE" ? "badge-published" : "badge-cancelled"}`}>
                      {inspectedVolunteer.status}
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>
                    {inspectedVolunteer.city} · Joined {new Date(inspectedVolunteer.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserProfile(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#888" }}
                aria-label="Close volunteer profile"
              >
                <span className="ms">close</span>
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
                gap: "10px",
                background: "#f8f9fc",
                border: "1px solid var(--line)",
                borderRadius: "14px",
                padding: "14px 16px",
                marginBottom: "14px",
                fontSize: "13px",
              }}
            >
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Email</div>
                <div style={{ fontWeight: 600, wordBreak: "break-word" }}>{inspectedVolunteer.email}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Mobile Number</div>
                <div style={{ fontWeight: 600 }}>{inspectedVolunteer.phone || "–"}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>UPI ID (For Payouts)</div>
                <div style={{ fontWeight: 600, fontFamily: "monospace" }}>{inspectedVolunteer.upi || "Not set"}</div>
              </div>
              <div>
                <div style={{ color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>Location &amp; Travel Radius</div>
                <div style={{ fontWeight: 600 }}>
                  {[inspectedVolunteer.address, inspectedVolunteer.area, inspectedVolunteer.city !== "–" ? inspectedVolunteer.city : "", inspectedVolunteer.pincode]
                    .filter(Boolean)
                    .join(", ") || "Not set"}{" "}
                  · {inspectedVolunteer.radiusKm} km
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "10px", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--muted)", fontWeight: 600 }}>Applied</div>
                <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px" }}>{inspectedVolunteer.totalApplications}</div>
              </div>
              <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "10px", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--muted)", fontWeight: 600 }}>Confirmed</div>
                <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px" }}>{inspectedVolunteer.confirmedAssignments}</div>
              </div>
              <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "10px", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--muted)", fontWeight: 600 }}>Attendance</div>
                <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px", color: inspectedVolunteer.attendanceRate >= 80 ? "var(--green)" : "var(--red)" }}>
                  {inspectedVolunteer.attendanceRate}%
                </div>
              </div>
              <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "10px", padding: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "11px", color: "var(--muted)", fontWeight: 600 }}>Cancels</div>
                <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px", color: inspectedVolunteer.cancelledCount >= 3 ? "var(--red)" : "#111" }}>
                  {inspectedVolunteer.cancelledCount} / 5
                </div>
              </div>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "6px" }}>Skills &amp; Preferred Roles</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {inspectedVolunteer.skills.map((sk) => (
                  <span key={sk} className="skill-mini-tag">{sk}</span>
                ))}
                {inspectedVolunteer.preferredCategories.map((cat) => (
                  <span key={cat} className="skill-mini-tag" style={{ background: "#eef2fe", color: "#1d4ed8", borderColor: "#c7d9fe" }}>
                    {cat}
                  </span>
                ))}
                {inspectedVolunteer.skills.length === 0 && inspectedVolunteer.preferredCategories.length === 0 && (
                  <span style={{ fontSize: "13px", color: "var(--muted)" }}>No skills or role preferences added yet.</span>
                )}
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#111", marginBottom: "6px" }}>Volunteer Experience</div>
              <div
                style={{
                  background: "#f8f9fc",
                  border: "1px solid var(--line)",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  fontSize: "13.5px",
                  lineHeight: 1.55,
                  color: inspectedVolunteer.experience ? "#1e293b" : "var(--muted)",
                  whiteSpace: "pre-line",
                }}
              >
                {inspectedVolunteer.experience || "No experience note provided yet."}
              </div>
            </div>

            <div className="modal-actions" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                className="btn sm"
                style={{
                  background: inspectedVolunteer.status === "ACTIVE" ? "#fff1f0" : "#e6f7ef",
                  color: inspectedVolunteer.status === "ACTIVE" ? "#cf1322" : "#05944f",
                  border: `1px solid ${inspectedVolunteer.status === "ACTIVE" ? "#ffa39e" : "#a3e0c0"}`,
                }}
                onClick={() => handleToggleUserAccountStatus(inspectedVolunteer.id, inspectedVolunteer.name, inspectedVolunteer.status)}
              >
                {inspectedVolunteer.status === "ACTIVE" ? "Suspend Account" : "Reactivate Account"}
              </button>
              <button type="button" className="btn sm ghost" onClick={() => setSelectedUserProfile(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Action Modal Dialog */}
      {activeDialog && (
        <div className="modal-backdrop" onClick={() => setActiveDialog(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{activeDialog.title}</h3>
            <p>{activeDialog.body}</p>
            {activeDialog.inputPlaceholder && (
              <input
                type="text"
                className="inp modal-input"
                placeholder={activeDialog.inputPlaceholder}
                value={dialogInput}
                onChange={(e) => setDialogInput(e.target.value)}
                autoFocus
              />
            )}
            <div className="modal-actions">
              <button className="btn sm ghost" onClick={() => setActiveDialog(null)}>
                Cancel
              </button>
              <button
                className="btn sm"
                onClick={async () => {
                  await activeDialog.onConfirm(dialogInput);
                  setActiveDialog(null);
                  setDialogInput("");
                }}
              >
                {activeDialog.confirmText || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Change Password Modal Dialog */}
      {showChangePassword && (
        <div className="modal-backdrop" onClick={() => setShowChangePassword(false)}>
          <div className="modal-box" style={{ maxWidth: "460px" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <span className="ms" style={{ fontSize: "24px" }}>lock</span>
              <h3 style={{ margin: 0, fontSize: "20px" }}>Change Admin Password</h3>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "14px", margin: "0 0 18px" }}>
              Update your administrator credentials. Minimum 8 characters.
            </p>

            {pwError && (
              <div style={{ background: "#fde8e8", color: "#e11900", padding: "10px 14px", borderRadius: "10px", fontSize: "13px", fontWeight: 600, marginBottom: "16px" }}>
                {pwError}
              </div>
            )}

            <form onSubmit={handleChangeAdminPassword}>
              <div className="form-group" style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>Current Password *</label>
                <input
                  type="password"
                  className="inp"
                  placeholder="Enter current password"
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>New Password *</label>
                <input
                  type="password"
                  className="inp"
                  placeholder="At least 8 characters"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>Confirm New Password *</label>
                <input
                  type="password"
                  className="inp"
                  placeholder="Re-enter new password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn sm ghost"
                  onClick={() => setShowChangePassword(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn sm"
                  disabled={pwSubmitting}
                >
                  <span className="ms">lock_reset</span>
                  {pwSubmitting ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMsg && <div className="toast-pop">{toastMsg}</div>}
    </div>
  );
}
