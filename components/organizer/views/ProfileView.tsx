"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useOrganizer } from "../OrganizerProvider";

function SocialBadgeLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: string;
}) {
  if (!href) return null;
  const fullHref = /^https?:\/\//i.test(href) ? href : `https://${href}`;
  return (
    <a
      href={fullHref}
      target="_blank"
      rel="noopener noreferrer"
      className="tag"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        background: "#f4f5fa",
        color: "#111",
        border: "1px solid var(--line)",
        textDecoration: "none",
        fontSize: "12px",
        fontWeight: 600,
        padding: "4px 10px",
        borderRadius: "8px",
      }}
    >
      <span className="ms" style={{ fontSize: "14px" }}>{icon}</span>
      {label}
    </a>
  );
}

export default function ProfileView() {
  const { data, updateProfile, toast } = useOrganizer();
  const { profile } = data;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name || "");
  const [orgName, setOrgName] = useState(profile.orgName || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [description, setDescription] = useState(profile.description || "");
  const [logoUrl, setLogoUrl] = useState(profile.logoUrl || "");
  const [website, setWebsite] = useState(profile.website || "");
  const [instagram, setInstagram] = useState(profile.instagram || "");
  const [facebook, setFacebook] = useState(profile.facebook || "");
  const [linkedin, setLinkedin] = useState(profile.linkedin || "");
  const [otherSocial, setOtherSocial] = useState(profile.otherSocial || "");

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name || "");
    setOrgName(profile.orgName || "");
    setPhone(profile.phone || "");
    setDescription(profile.description || "");
    setLogoUrl(profile.logoUrl || "");
    setWebsite(profile.website || "");
    setInstagram(profile.instagram || "");
    setFacebook(profile.facebook || "");
    setLinkedin(profile.linkedin || "");
    setOtherSocial(profile.otherSocial || "");
  }, [profile]);

  const isIncomplete = !profile.phone || !profile.description;

  const handleLogoFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file (PNG, JPG, WEBP, or GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Logo file must be under 5MB.");
      return;
    }

    // Immediate preview fallback while uploading
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl((prev) => prev || (reader.result as string));
      }
    };
    reader.readAsDataURL(file);

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      if (res.ok && result.url) {
        setLogoUrl(result.url);
        toast("Company logo uploaded. Click Save Profile to keep changes.");
      } else {
        toast(result?.error || "Could not upload logo file.");
      }
    } catch {
      toast("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await handleLogoFile(file);
  };

  const removeLogo = () => {
    setLogoUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: Record<string, string> = {};
    if (name.trim().length < 2) nextErrs.name = "Enter your full name (at least 2 letters).";
    if (orgName.trim().length < 2) nextErrs.orgName = "Enter your company or team name (at least 2 letters).";
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
      nextErrs.phone = "Enter a valid 10-digit mobile number.";
    }
    if (description.trim().length > 2500) {
      nextErrs.description = "Description must be under 2,500 characters.";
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
        logoUrl: logoUrl.trim(),
        website: website.trim(),
        instagram: instagram.trim(),
        facebook: facebook.trim(),
        linkedin: linkedin.trim(),
        otherSocial: otherSocial.trim(),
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
      <div
        className="org-crew-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h2>Organizer Profile</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Add your company logo, website, social links, and details so Admin and volunteers know your event team.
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
        <div style={{ display: "flex", alignItems: "center", gap: "16px", minWidth: 0 }}>
          <div
            style={{
              width: "72px",
              height: "58px",
              borderRadius: "12px",
              background: logoUrl ? "#fff" : "#111",
              border: logoUrl ? "1px solid var(--line)" : "none",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              fontSize: "20px",
              fontWeight: 700,
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={orgName || "Company logo"}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            ) : (
              initials
            )}
          </div>
          <div style={{ minWidth: 0 }}>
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
            {(website || instagram || facebook || linkedin || otherSocial) && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
                <SocialBadgeLink href={website} label="Website" icon="language" />
                <SocialBadgeLink href={instagram} label="Instagram" icon="photo_camera" />
                <SocialBadgeLink href={facebook} label="Facebook" icon="thumb_up" />
                <SocialBadgeLink href={linkedin} label="LinkedIn" icon="work" />
                <SocialBadgeLink href={otherSocial} label="Social Link" icon="link" />
              </div>
            )}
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
          <span>Complete your phone number and organization description below so Admin can check and approve your organizer profile.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
            gap: "18px",
            marginTop: "18px",
          }}
        >
          {/* Left Panel: Company Logo & Basic Details */}
          <div className="panel" style={{ padding: "22px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "17px" }}>Company Logo &amp; Basic Details</h3>

            {/* Logo Uploader */}
            <div
              style={{
                background: "#f8f9fc",
                border: "1px solid var(--line)",
                borderRadius: "12px",
                padding: "14px",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "14px",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  width: "76px",
                  height: "60px",
                  borderRadius: "10px",
                  background: logoUrl ? "#fff" : "#111",
                  border: "1px solid var(--line)",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  fontSize: "18px",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Company logo preview"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                ) : (
                  initials
                )}
              </div>

              <div style={{ flex: 1, minWidth: "180px" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#111" }}>
                  Company Logo (Profile Picture)
                </div>
                <div style={{ fontSize: "12px", color: "var(--muted)", marginTop: "2px" }}>
                  Shown in your header avatar, Admin list, and event pages. PNG, JPG, or WEBP.
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleLogoChange}
                    style={{ display: "none" }}
                    id="org_logo_input"
                  />
                  <button
                    type="button"
                    className="btn sm ghost"
                    disabled={uploadingLogo}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className="ms" style={{ fontSize: "16px" }}>upload</span>
                    {uploadingLogo ? "Uploading..." : logoUrl ? "Change Logo" : "Upload Logo"}
                  </button>
                  {logoUrl && (
                    <button
                      type="button"
                      className="btn sm ghost"
                      onClick={removeLogo}
                      style={{ color: "var(--red)" }}
                    >
                      <span className="ms" style={{ fontSize: "16px" }}>delete</span>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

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

          {/* Right Panel: Website & Social Links */}
          <div className="panel" style={{ padding: "22px" }}>
            <h3 style={{ margin: "0 0 6px", fontSize: "17px" }}>Website &amp; Social Links</h3>
            <p style={{ margin: "0 0 16px", fontSize: "12.5px", color: "var(--muted)" }}>
              Share your team website and social pages so volunteers and Admin can check your past work.
            </p>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_website" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Organization / Event Team Website
              </label>
              <input
                id="org_website"
                type="url"
                className="inp"
                placeholder="https://www.yourcompany.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_instagram" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Instagram
              </label>
              <input
                id="org_instagram"
                type="text"
                className="inp"
                placeholder="https://instagram.com/yourteam or @yourteam"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_facebook" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Facebook
              </label>
              <input
                id="org_facebook"
                type="text"
                className="inp"
                placeholder="https://facebook.com/yourpage"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: "14px" }}>
              <label htmlFor="org_linkedin" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                LinkedIn
              </label>
              <input
                id="org_linkedin"
                type="text"
                className="inp"
                placeholder="https://linkedin.com/company/yourteam"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="org_other_social" style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Other Social / Portfolio Link (X, YouTube, Linktree)
              </label>
              <input
                id="org_other_social"
                type="url"
                className="inp"
                placeholder="https://youtube.com/@yourteam or https://x.com/yourteam"
                value={otherSocial}
                onChange={(e) => setOtherSocial(e.target.value)}
              />
            </div>
          </div>

          {/* Full-Width Bottom Panel: Spacious About Organization Box */}
          <div className="panel" style={{ padding: "22px", gridColumn: "1 / -1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px", flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "17px" }}>About Your Organization &amp; Events</h3>
                <p style={{ margin: "4px 0 0", fontSize: "12.5px", color: "var(--muted)" }}>
                  Write clearly about your event team, the types of shows or programs you run, and how you work with volunteers.
                </p>
              </div>
              <span style={{ fontSize: "12px", color: description.length > 2400 ? "var(--red)" : "var(--muted)", fontWeight: 600 }}>
                {description.length} / 2500
              </span>
            </div>

            <div className="form-group">
              <textarea
                id="org_desc"
                rows={10}
                className="inp"
                style={{
                  width: "100%",
                  minHeight: "220px",
                  height: "auto",
                  padding: "14px 16px",
                  resize: "vertical",
                  lineHeight: 1.6,
                  fontSize: "14.5px",
                }}
                placeholder="Example: We are a Chennai-based event management team running music concerts, college fests, corporate shows, and exhibitions across Tamil Nadu. Our team supports 50 to 300 volunteers per show with clear shift timings, on-site meals, and timely payouts..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {errs.description && (
                <div style={{ color: "var(--red)", fontSize: "12px", marginTop: "6px" }}>{errs.description}</div>
              )}
            </div>

            {errs.form && (
              <div style={{ color: "var(--red)", fontSize: "13px", fontWeight: 600, marginTop: "12px" }}>
                {errs.form}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "18px",
                paddingTop: "16px",
                borderTop: "1px solid var(--line)",
                flexWrap: "wrap",
              }}
            >
              <Link className="btn ghost sm" href="/organizer/password">
                <span className="ms" style={{ fontSize: "16px" }}>lock</span>
                Change Password
              </Link>
              <button type="submit" className="btn sm" disabled={saving || uploadingLogo}>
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
