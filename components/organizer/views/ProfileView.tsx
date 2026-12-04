"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useOrganizer } from "../OrganizerProvider";

export default function ProfileView() {
  const { data, updateProfile } = useOrganizer();
  const { profile } = data;

  const [name, setName] = useState(profile.name || "");
  const [orgName, setOrgName] = useState(profile.orgName || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [description, setDescription] = useState(profile.description || "");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name || "");
    setOrgName(profile.orgName || "");
    setPhone(profile.phone || "");
    setDescription(profile.description || "");
  }, [profile]);

  const isIncomplete = !profile.phone || !profile.description;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: Record<string, string> = {};
    if (name.trim().length < 2) nextErrs.name = "Enter your full name (at least 2 letters).";
    if (orgName.trim().length < 2) nextErrs.orgName = "Enter your company or team name (at least 2 letters).";
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
      nextErrs.phone = "Enter a valid 10-digit mobile number.";
    }
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        orgName: orgName.trim(),
        phone: phone.trim(),
        description: description.trim(),
      });
    } catch (err: any) {
      setErrs({ form: err?.message || "Could not save organizer profile." });
    } finally {
      setSaving(false);
    }
  };

  const initials = (orgName || name || "OR")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="org-crew-container">
      <div className="org-crew-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2>Organizer Profile</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Create or update your company details so Admin can approve your account and trust your events.
          </p>
        </div>
        <Link className="btn sm ghost" href="/organizer?tab=overview">
          <span className="ms" style={{ fontSize: "16px" }}>arrow_back</span>
          Back to Overview
        </Link>
      </div>

      {/* Summary Header Card */}
      <div
        className="panel"
        style={{
          marginTop: "16px",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "64px",
              height: "52px",
              borderRadius: "12px",
              background: "#111",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              fontSize: "20px",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: "20px" }}>{orgName || name || "Organizer"}</h3>
              {profile.verified ? (
                <span className="badge-verified" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <span className="ms" style={{ fontSize: "14px" }}>verified</span> Checked Organizer
                </span>
              ) : (
                <span className="badge-pay badge-pay-pending">Waiting for Admin Check</span>
              )}
            </div>
            <div style={{ fontSize: "13px", color: "var(--muted)", marginTop: "4px" }}>
              {profile.email} · {data.stats.totalEvents} Event{data.stats.totalEvents === 1 ? "" : "s"} Posted
            </div>
          </div>
        </div>

        <Link className="btn sm" href="/organizer?tab=create">
          <span className="ms" style={{ fontSize: "16px" }}>add</span>
          Post New Event
        </Link>
      </div>

      {isIncomplete && (
        <div
          style={{
            marginTop: "14px",
            background: "#fffbe6",
            border: "1px solid #ffe58f",
            borderRadius: "14px",
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "13.5px",
            color: "#92400e",
          }}
        >
          <span className="ms" style={{ fontSize: "20px" }}>info</span>
          <span>Complete your phone number and short organization description below so Admin can check and approve your organizer profile.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: "18px", marginTop: "18px" }}>
          {/* Left Panel: Main Details */}
          <div className="panel" style={{ padding: "22px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "17px" }}>Basic &amp; Company Details</h3>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_person_name" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Your Full Name *
              </label>
              <input
                id="org_person_name"
                type="text"
                className="inp"
                placeholder="e.g. Mathangi S."
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errs.name && <div style={{ color: "var(--red)", fontSize: "12px", marginTop: "4px" }}>{errs.name}</div>}
            </div>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_company_name" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Organization / Event Team Name *
              </label>
              <input
                id="org_company_name"
                type="text"
                className="inp"
                placeholder="e.g. Grand Events Hub"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
              />
              {errs.orgName && <div style={{ color: "var(--red)", fontSize: "12px", marginTop: "4px" }}>{errs.orgName}</div>}
            </div>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_email" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Account Email
              </label>
              <input
                id="org_email"
                type="text"
                className="inp"
                value={profile.email}
                readOnly
                style={{ background: "#f4f4fa", color: "var(--muted)" }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="org_phone" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Private Mobile Number
              </label>
              <input
                id="org_phone"
                type="tel"
                className="inp"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {errs.phone && <div style={{ color: "var(--red)", fontSize: "12px", marginTop: "4px" }}>{errs.phone}</div>}
              <p style={{ fontSize: "12px", color: "var(--muted)", margin: "6px 0 0" }}>
                Only CrewHub Admin sees this number to check your account. It is never shown to volunteers.
              </p>
            </div>
          </div>

          {/* Right Panel: About Organization & Save */}
          <div className="panel" style={{ padding: "22px", display: "flex", flexDirection: "column" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "17px" }}>About Your Events</h3>

            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="org_desc" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Short Description
              </label>
              <textarea
                id="org_desc"
                rows={6}
                className="inp"
                style={{ height: "auto", padding: "12px 14px", resize: "vertical", lineHeight: 1.5 }}
                placeholder="Tell CrewHub what types of events you run (concerts, college fests, expos, weddings, corporate shows)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <p style={{ fontSize: "12px", color: "var(--muted)", margin: "6px 0 0" }}>
                Shown as your organizer bio for your events.
              </p>
            </div>

            {errs.form && (
              <div style={{ color: "var(--red)", fontSize: "13px", fontWeight: 600, marginTop: "12px" }}>
                {errs.form}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid var(--line)" }}>
              <Link className="btn ghost sm" href="/organizer/password">
                <span className="ms" style={{ fontSize: "16px" }}>lock</span>
                Change Password
              </Link>
              <button type="submit" className="btn sm" disabled={saving}>
                <span className="ms" style={{ fontSize: "16px" }}>save</span>
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
