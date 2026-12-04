"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useOrganizer } from "../OrganizerProvider";

function HeroSocialLink({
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
      className="org-profile-hero-link"
    >
      <span className="ms" style={{ fontSize: "15px" }}>{icon}</span>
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
  const [upi, setUpi] = useState(profile.upi || "");
  const [description, setDescription] = useState(profile.description || "");
  const [logoUrl, setLogoUrl] = useState(profile.logoUrl || "");
  const [website, setWebsite] = useState(profile.website || "");
  const [instagram, setInstagram] = useState(profile.instagram || "");
  const [facebook, setFacebook] = useState(profile.facebook || "");
  const [linkedin, setLinkedin] = useState(profile.linkedin || "");
  const [otherSocial, setOtherSocial] = useState(profile.otherSocial || "");

  const [isDragging, setIsDragging] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name || "");
    setOrgName(profile.orgName || "");
    setPhone(profile.phone || "");
    setUpi(profile.upi || "");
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
        toast("Company logo uploaded. Click Save profile to keep changes.");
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

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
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
    if (upi.trim() && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upi.trim())) {
      nextErrs.upi = "Enter a valid UPI ID (e.g. name@okaxis).";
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
        upi: upi.trim(),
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
    <div className="org-page">
      {/* CrewHub Page Header */}
      <div className="head">
        <div>
          <h1>Organizer profile</h1>
          <p className="sub">
            Keep your team details, logo, website, and social links updated so Admin and volunteers trust your events.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link className="btn sec sm" href="/organizer?tab=overview">
            <span className="ms" style={{ fontSize: "16px" }}>arrow_back</span>
            Back to overview
          </Link>
          <Link className="btn sm" href="/organizer?tab=create">
            <span className="ms" style={{ fontSize: "16px" }}>add</span>
            Post event
          </Link>
        </div>
      </div>

      {/* CrewHub Signature Black Hero Identity Card */}
      <div className="hero2" style={{ marginBottom: "20px" }}>
        <div className="org-profile-hero-row">
          <div className="org-profile-hero-main">
            <div className={`org-profile-logo-frame ${logoUrl ? "has-logo" : ""}`}>
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={orgName || "Company logo"} />
              ) : (
                initials
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <span className="hi" style={{ color: "#ffffff", fontWeight: 700, fontSize: "20px" }}>
                  {orgName || name || "Organizer"}
                </span>
                {profile.verified ? (
                  <span
                    className="tag"
                    style={{
                      margin: 0,
                      background: "var(--mint)",
                      color: "#0d5a38",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <span className="ms" style={{ fontSize: "14px" }}>verified</span> Checked Organizer
                  </span>
                ) : (
                  <span className="tag" style={{ margin: 0, background: "var(--butter)", color: "#111" }}>
                    Waiting for Admin check
                  </span>
                )}
              </div>
              <div style={{ fontSize: "13.5px", color: "#c8c8d2", marginTop: "4px" }}>
                {name ? `Owner: ${name} · ` : ""}
                {profile.email} · {data.stats.totalEvents} event{data.stats.totalEvents === 1 ? "" : "s"} posted
              </div>

              {(website || instagram || facebook || linkedin || otherSocial) && (
                <div className="org-profile-hero-links">
                  <HeroSocialLink href={website} label="Website" icon="language" />
                  <HeroSocialLink href={instagram} label="Instagram" icon="photo_camera" />
                  <HeroSocialLink href={facebook} label="Facebook" icon="thumb_up" />
                  <HeroSocialLink href={linkedin} label="LinkedIn" icon="work" />
                  <HeroSocialLink href={otherSocial} label="Social Link" icon="link" />
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="org-hero-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingLogo}
            >
              <span className="ms">photo_camera</span>
              <span>{uploadingLogo ? "Uploading..." : logoUrl ? "Change logo" : "Upload logo"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Incomplete Profile Notice */}
      {isIncomplete && (
        <div
          className="offer"
          style={{
            background: "var(--butter)",
            borderColor: "#eadc8c",
            color: "#111",
          }}
        >
          <span className="ms" style={{ fontSize: "22px" }}>info</span>
          <div className="t" style={{ fontSize: "14px" }}>
            <b>Complete your profile:</b> Add your mobile number and organization description below so Admin can check and approve your account.
          </div>
        </div>
      )}

      {/* Hidden Shared File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleLogoChange}
        style={{ display: "none" }}
        id="org_logo_input"
      />

      <form className="f" onSubmit={handleSubmit} noValidate>
        <div className="pf">
          {/* Left Panel: Company Logo & Basic Details */}
          <div className="panel">
            <div className="ph">
              <h2>Company logo &amp; details</h2>
            </div>
            <div className="pad">
              <div
                className={`org-logo-upload-box ${isDragging ? "dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className={`org-logo-thumb ${logoUrl ? "has-logo" : ""}`}>
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoUrl} alt="Company logo preview" />
                  ) : (
                    initials
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: "#111" }}>
                    Company logo (profile picture)
                  </div>
                  <div style={{ fontSize: "12.5px", color: "var(--muted)", marginTop: "2px", lineHeight: 1.4 }}>
                    Drop an image here or click upload. Shown on your events, header menu, and Admin review list.
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn sec sm"
                      disabled={uploadingLogo}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <span className="ms" style={{ fontSize: "16px" }}>upload</span>
                      {uploadingLogo ? "Uploading..." : logoUrl ? "Change logo" : "Upload logo"}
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

              <label htmlFor="org_person_name">Your full name *</label>
              <input
                id="org_person_name"
                type="text"
                placeholder="e.g. Mathangi S."
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <p className="er">{errs.name}</p>

              <label htmlFor="org_company_name" style={{ marginTop: "8px" }}>
                Organization or event team name *
              </label>
              <input
                id="org_company_name"
                type="text"
                placeholder="e.g. Grand Events Hub"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
              />
              <p className="er">{errs.orgName}</p>

              <label htmlFor="org_email" style={{ marginTop: "8px" }}>Account email</label>
              <input
                id="org_email"
                type="text"
                value={profile.email}
                readOnly
              />

              <label htmlFor="org_phone">Private mobile number</label>
              <input
                id="org_phone"
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <p className="er">{errs.phone}</p>
              <p className="sub" style={{ fontSize: "12.5px", marginTop: "-2px" }}>
                Only CrewHub Admin sees this number to check your account. Never shown to volunteers.
              </p>

              <label htmlFor="org_upi" style={{ marginTop: "12px" }}>Organizer UPI ID</label>
              <input
                id="org_upi"
                type="text"
                placeholder="e.g. yourname@oksbi"
                value={upi}
                onChange={(e) => setUpi(e.target.value)}
              />
              <p className="er">{errs.upi}</p>
              <p className="sub" style={{ fontSize: "12.5px", marginTop: "-2px" }}>
                Used for paying event fees and receiving refunds if an event is cancelled.
              </p>
            </div>
          </div>

          {/* Right Panel: Website & Social Links */}
          <div className="panel">
            <div className="ph">
              <h2>Website &amp; social links</h2>
              <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: 600 }}>Optional</span>
            </div>
            <div className="pad">
              <p className="sub" style={{ fontSize: "13px", margin: "0 0 6px" }}>
                Add your website and social pages so Admin and volunteers can verify your event team.
              </p>

              <label htmlFor="org_website" className="org-field-head">
                <span className="ms">language</span>
                Organization or team website
              </label>
              <input
                id="org_website"
                type="url"
                placeholder="https://www.yourteam.com"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />

              <label htmlFor="org_instagram" className="org-field-head">
                <span className="ms">photo_camera</span>
                Instagram
              </label>
              <input
                id="org_instagram"
                type="text"
                placeholder="https://instagram.com/yourteam or @yourteam"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
              />

              <label htmlFor="org_facebook" className="org-field-head">
                <span className="ms">thumb_up</span>
                Facebook
              </label>
              <input
                id="org_facebook"
                type="text"
                placeholder="https://facebook.com/yourpage"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
              />

              <label htmlFor="org_linkedin" className="org-field-head">
                <span className="ms">work</span>
                LinkedIn
              </label>
              <input
                id="org_linkedin"
                type="text"
                placeholder="https://linkedin.com/company/yourteam"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
              />

              <label htmlFor="org_other_social" className="org-field-head">
                <span className="ms">link</span>
                Other link (YouTube, X, Linktree)
              </label>
              <input
                id="org_other_social"
                type="url"
                placeholder="https://youtube.com/@yourteam"
                value={otherSocial}
                onChange={(e) => setOtherSocial(e.target.value)}
              />
            </div>
          </div>

          {/* Full-Width Bottom Panel: Spacious About Organization Box */}
          <div className="panel" style={{ gridColumn: "1 / -1" }}>
            <div className="ph">
              <h2>About your organization &amp; events</h2>
              <span
                className="tag"
                style={{
                  margin: 0,
                  background: description.length > 2400 ? "#fde8e8" : "var(--lav)",
                  color: description.length > 2400 ? "var(--red)" : "#111",
                }}
              >
                {description.length} / 2500
              </span>
            </div>
            <div className="pad">
              <p className="sub" style={{ fontSize: "13.5px", margin: "0 0 12px" }}>
                Tell volunteers and CrewHub Admin about your company, the events you organize, and how your team works.
              </p>

              <textarea
                id="org_desc"
                rows={10}
                style={{
                  minHeight: "230px",
                  resize: "vertical",
                  lineHeight: 1.65,
                }}
                placeholder="Example: We are a Chennai-based event team organizing music concerts, college fests, expos, and corporate shows across Tamil Nadu. Our team manages 50 to 300 crew members per event with clear reporting times, meals on site, and prompt payouts..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {errs.description && <p className="er">{errs.description}</p>}
              {errs.form && <p className="er" style={{ fontWeight: 600, marginTop: "8px" }}>{errs.form}</p>}

              <div className="org-profile-actions-bar">
                <Link className="btn sec" href="/organizer/password">
                  <span className="ms" style={{ fontSize: "18px" }}>lock</span>
                  Change password
                </Link>
                <button type="submit" className="btn" disabled={saving || uploadingLogo}>
                  <span className="ms" style={{ fontSize: "18px" }}>save</span>
                  {saving ? "Saving..." : "Save profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
