"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useOrganizer } from "../OrganizerProvider";
import EventSearchSelect from "../EventSearchSelect";

export default function AttendanceView() {
  const { data, updateAttendance } = useOrganizer();
  const searchParams = useSearchParams();
  const initialEventId = searchParams.get("eventId");

  const { events, applicants } = data;

  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    if (initialEventId && initialEventId !== "ALL") return initialEventId;
    return events[0]?.id || "ALL";
  });

  const confirmedCrew = applicants.filter(
    (a) => a.status === "CONFIRMED" && (selectedEventId === "ALL" || a.eventId === selectedEventId)
  );

  const checkedInCount = confirmedCrew.filter((c) => c.attendance?.status === "CHECKED_IN").length;
  const checkedOutCount = confirmedCrew.filter((c) => c.attendance?.status === "CHECKED_OUT").length;

  return (
    <div className="org-crew-container">
      <div className="org-crew-header">
        <div>
          <h2>Event Day Attendance</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Track real-time volunteer check-ins and check-outs. Updates sync immediately to Admin and Volunteer dashboards.
          </p>
        </div>
      </div>

      {/* Searchable Event Select */}
      <EventSearchSelect
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          city: e.city,
          venue: e.venue,
          badgeText: `${e.confirmedCrew}/${e.totalVacancies} crew`,
        }))}
        selectedEventId={selectedEventId}
        onSelect={setSelectedEventId}
      />

      {/* Quick Attendance Stats */}
      <div style={{ display: "flex", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
        <div className="capsule-stat-pill" style={{ background: "#e6f7ef", color: "#05944f" }}>
          <span className="ms">how_to_reg</span>
          <span>Checked In: <b>{checkedInCount}</b></span>
        </div>
        <div className="capsule-stat-pill" style={{ background: "#eaf1fb", color: "#1a73e8" }}>
          <span className="ms">done_all</span>
          <span>Checked Out: <b>{checkedOutCount}</b></span>
        </div>
        <div className="capsule-stat-pill" style={{ background: "#fff", border: "1px solid var(--line)" }}>
          <span className="ms">group</span>
          <span>Total Confirmed Crew: <b>{confirmedCrew.length}</b></span>
        </div>
      </div>

      {/* Table */}
      <div className="panel" style={{ marginTop: "16px" }}>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Crew Member</th>
                <th>Role & Event</th>
                <th>Status</th>
                <th>Check In Time</th>
                <th>Check Out Time</th>
                <th>Mark Status</th>
              </tr>
            </thead>
            <tbody>
              {confirmedCrew.map((c) => {
                const attStatus = c.attendance?.status || "NOT_CHECKED_IN";
                const inTime = c.attendance?.checkInAt
                  ? new Date(c.attendance.checkInAt).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "numeric",
                      hour12: true,
                    })
                  : "–";
                const outTime = c.attendance?.checkOutAt
                  ? new Date(c.attendance.checkOutAt).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "numeric",
                      hour12: true,
                    })
                  : "–";

                return (
                  <tr key={c.id}>
                    <td>
                      <b>{c.workerName}</b>
                      <div style={{ fontSize: "12px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                        <span className="ms" style={{ fontSize: "13px" }}>location_on</span> {c.workerCity} · Verified Crew
                      </div>
                    </td>
                    <td>
                      <div><b>{c.jobName}</b></div>
                      <div style={{ fontSize: "12px", color: "var(--muted)" }}>{c.eventTitle}</div>
                    </td>
                    <td>
                      <span className={`badge-att badge-att-${attStatus.toLowerCase()}`}>
                        {attStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>{inTime}</td>
                    <td>{outTime}</td>
                    <td>
                      <div className="att-btn-group">
                        <button
                          type="button"
                          className={`btn sm ${attStatus === "CHECKED_IN" ? "" : "ghost"}`}
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => updateAttendance(c.id, "CHECKED_IN")}
                        >
                          Check In
                        </button>
                        <button
                          type="button"
                          className={`btn sm ${attStatus === "CHECKED_OUT" ? "" : "ghost"}`}
                          style={{ padding: "4px 8px", fontSize: "11px" }}
                          onClick={() => updateAttendance(c.id, "CHECKED_OUT")}
                        >
                          Check Out
                        </button>
                        <button
                          type="button"
                          className={`btn sm ${attStatus === "ABSENT" ? "" : "ghost"}`}
                          style={{ padding: "4px 8px", fontSize: "11px", color: "var(--red)" }}
                          onClick={() => updateAttendance(c.id, "ABSENT")}
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {confirmedCrew.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                    No confirmed crew found for this event yet. Accept applicants from the Crew tab.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
