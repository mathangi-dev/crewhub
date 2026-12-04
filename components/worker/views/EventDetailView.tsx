"use client";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/worker/format";
import { Badge, Empty } from "../ui";
import { useWorker } from "../WorkerProvider";

function parseDescription(desc: string) {
  const parts = desc.split(/--- (?:Coordinator & Contact Info|On-Site Check-In & Desk Info) ---/i);
  const mainDesc = parts[0]?.trim() || desc;
  const contactPart = parts[1]?.trim() || "";

  let coordinator: string | null = null;
  let note: string | null = null;

  if (contactPart) {
    const lines = contactPart.split("\n");
    for (const l of lines) {
      const matchCoord = l.match(/(?:Coordinator|Venue Desk Lead):\s*(.+)/i);
      if (matchCoord) coordinator = matchCoord[1].trim();

      const matchNote = l.match(/On-site note:\s*(.+)/i);
      if (matchNote) note = matchNote[1].trim();
    }
  }

  return { mainDesc, coordinator, note };
}

export default function EventDetailView({ id }: { id: string }) {
  const { events, apps, apply } = useWorker();
  const [pick, setPick] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const e = events.find((x) => x.id === id);
  const back = <Link className="bk" href="/worker/events"><span className="ms">arrow_back</span>Events</Link>;
  if (!e) return <>{back}<Empty>This event was not found.</Empty></>;
  const mine = apps.find((a) => a.ev === e.id);
  const wages = e.jobs.map((j) => j.w);
  const minWage = wages.length ? Math.min(...wages) : 0;
  const maxWage = wages.length ? Math.max(...wages) : 0;
  const wageRange = minWage === maxWage ? money(minWage) : `${money(minWage)} – ${money(maxWage)}`;
  const totalSpots = e.jobs.reduce((acc, j) => acc + j.v, 0);
  const { mainDesc, coordinator, note } = parseDescription(e.desc);

  async function submit() {
    if (pick === null) { setError("Choose a role to apply for."); return; }
    const selectedJob = e?.jobs[pick];
    if (!selectedJob) return;
    setSubmitting(true);
    setError("");
    const err = await apply(e.id, selectedJob.id);
    setSubmitting(false);
    if (err) setError(err);
  }

  return (
    <>
      {back}
      <div
        className="dpo"
        style={{
          background: e.posterUrl ? "#111" : e.b,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {e.posterUrl ? (
          <img
            src={e.posterUrl}
            alt={e.n}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <span className="ms">{e.i}</span>
        )}
      </div>
      <div className="head">
        <div>
          <h1>{e.n}</h1>
          <p className="sub">{e.c} · Organized by {e.org}</p>
        </div>
        {mine ? (
          <div><Badge st={mine.st} /></div>
        ) : (
          <div className="mobile-only">
            <a className="btn sm" href="#apply">Apply</a>
          </div>
        )}
      </div>
      <div className="dt">
        <div>
          <div className="panel">
            <div className="ph" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <h2>About this event</h2>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <span className="badge-verified">
                  <span className="ms" style={{ fontSize: "14px" }}>verified</span> Verified Event
                </span>
                <span className="tag tg-pop" style={{ fontSize: "12px", margin: 0 }}>{e.c}</span>
              </div>
            </div>

            <div className="pad" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Structured Key Metrics Bar */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 130px), 1fr))", gap: "10px" }}>
                <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "12px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--muted)", fontSize: "12px", fontWeight: 600 }}>
                    <span className="ms" style={{ fontSize: "16px", color: "var(--blue)" }}>group</span> Total Vacancies
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: "#111" }}>
                    {totalSpots} spots
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--muted)" }}>across {e.jobs.length} roles</div>
                </div>

                <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "12px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--muted)", fontSize: "12px", fontWeight: 600 }}>
                    <span className="ms" style={{ fontSize: "16px", color: "#05944f" }}>payments</span> Daily Wage
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px", color: "#111" }}>
                    {wageRange}
                  </div>
                  <div style={{ fontSize: "11px", color: "#05944f", fontWeight: 600 }}>Direct UPI Transfer</div>
                </div>

                <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "12px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--muted)", fontSize: "12px", fontWeight: 600 }}>
                    <span className="ms" style={{ fontSize: "16px", color: "#d97706" }}>schedule</span> Shift Timing
                  </div>
                  <div style={{ fontSize: "14.5px", fontWeight: 700, marginTop: "4px", color: "#111", lineHeight: 1.2 }}>
                    {e.time}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "2px" }}>Report by {e.rep}</div>
                </div>

                <div style={{ background: "#f8f9fc", border: "1px solid var(--line)", borderRadius: "12px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--muted)", fontSize: "12px", fontWeight: 600 }}>
                    <span className="ms" style={{ fontSize: "16px", color: "#7c3aed" }}>business</span> Organizer
                  </div>
                  <div style={{ fontSize: "15px", fontWeight: 700, marginTop: "4px", color: "#111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={e.org}>
                    {e.org}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--muted)" }}>{e.city}</div>
                </div>
              </div>

              {/* Event Overview Section */}
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: 700, margin: "0 0 8px", color: "#111" }}>Event Overview</h3>
                <p style={{ margin: 0, fontSize: "14.5px", lineHeight: "1.65", color: "#374151", whiteSpace: "pre-line" }}>
                  {mainDesc}
                </p>
              </div>

              {/* Volunteer Highlights & Guidelines Grid */}
              <div style={{ background: "#f9fafb", border: "1px solid var(--line)", borderRadius: "14px", padding: "16px" }}>
                <h3 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 12px", color: "#111", display: "flex", alignItems: "center", gap: "6px" }}>
                  <span className="ms" style={{ fontSize: "18px", color: "var(--blue)" }}>verified_user</span> Volunteer Guidelines & Perks
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "12px" }}>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <span className="ms" style={{ fontSize: "18px", color: "#05944f", flexShrink: 0, marginTop: "2px" }}>check_circle</span>
                    <div style={{ fontSize: "13px", lineHeight: "1.4" }}>
                      <b style={{ display: "block", color: "#111" }}>Fast Payouts</b>
                      <span style={{ color: "var(--muted)" }}>Direct to verified UPI account within 24-48 hours after event checkout.</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <span className="ms" style={{ fontSize: "18px", color: "#2563eb", flexShrink: 0, marginTop: "2px" }}>restaurant</span>
                    <div style={{ fontSize: "13px", lineHeight: "1.4" }}>
                      <b style={{ display: "block", color: "#111" }}>Meals & Refreshments</b>
                      <span style={{ color: "var(--muted)" }}>Meals and drinking water provided on-site during crew shifts.</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <span className="ms" style={{ fontSize: "18px", color: "#d97706", flexShrink: 0, marginTop: "2px" }}>badge</span>
                    <div style={{ fontSize: "13px", lineHeight: "1.4" }}>
                      <b style={{ display: "block", color: "#111" }}>Crew Pass & Briefing</b>
                      <span style={{ color: "var(--muted)" }}>Official crew identification provided with full team briefing upon arrival.</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <span className="ms" style={{ fontSize: "18px", color: "#7c3aed", flexShrink: 0, marginTop: "2px" }}>assignment_turned_in</span>
                    <div style={{ fontSize: "13px", lineHeight: "1.4" }}>
                      <b style={{ display: "block", color: "#111" }}>Attendance Tracking</b>
                      <span style={{ color: "var(--muted)" }}>Digital check-in / check-out verification to guarantee your work record.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: "12px", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", background: "#f8fafc", border: "1px solid var(--line)", borderRadius: "12px", padding: "14px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                  {e.orgProfile?.logoUrl ? (
                    <img
                      src={e.orgProfile.logoUrl}
                      alt={e.org}
                      style={{
                        width: "54px",
                        height: "44px",
                        borderRadius: "10px",
                        objectFit: "cover",
                        border: "1px solid var(--line)",
                        background: "#fff",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "54px",
                        height: "44px",
                        borderRadius: "10px",
                        background: "#111",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                        fontSize: "15px",
                        flexShrink: 0,
                      }}
                    >
                      {e.org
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
                      <b style={{ fontSize: "14.5px", color: "#111" }}>{e.org}</b>
                      {e.orgProfile?.verified && (
                        <span className="badge-verified" style={{ fontSize: "11px" }}>
                          <span className="ms" style={{ fontSize: "13px" }}>verified</span> Checked Organizer
                        </span>
                      )}
                    </div>
                    {e.orgProfile?.description && (
                      <p style={{ margin: "4px 0 0", fontSize: "12.5px", color: "var(--muted)", lineHeight: 1.45 }}>
                        {e.orgProfile.description}
                      </p>
                    )}
                    {(e.orgProfile?.website || e.orgProfile?.instagram || e.orgProfile?.facebook || e.orgProfile?.linkedin || e.orgProfile?.otherSocial) && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                        {e.orgProfile?.website && (
                          <a href={e.orgProfile.website} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 600, color: "var(--blue)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                            <span className="ms" style={{ fontSize: "14px" }}>language</span> Website
                          </a>
                        )}
                        {e.orgProfile?.instagram && (
                          <a href={e.orgProfile.instagram} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 600, color: "#c026d3", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                            <span className="ms" style={{ fontSize: "14px" }}>photo_camera</span> Instagram
                          </a>
                        )}
                        {e.orgProfile?.facebook && (
                          <a href={e.orgProfile.facebook} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 600, color: "#1d4ed8", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                            <span className="ms" style={{ fontSize: "14px" }}>thumb_up</span> Facebook
                          </a>
                        )}
                        {e.orgProfile?.linkedin && (
                          <a href={e.orgProfile.linkedin} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 600, color: "#0369a1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                            <span className="ms" style={{ fontSize: "14px" }}>work</span> LinkedIn
                          </a>
                        )}
                        {e.orgProfile?.otherSocial && (
                          <a href={e.orgProfile.otherSocial} target="_blank" rel="noopener noreferrer" style={{ fontSize: "12px", fontWeight: 600, color: "#334155", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                            <span className="ms" style={{ fontSize: "14px" }}>link</span> Social
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Coordinator / On-Site Assistance Card */}
              {(coordinator || note) ? (
                <div style={{ background: "#eef4ff", border: "1px solid #c7d9fe", borderRadius: "14px", padding: "16px" }}>
                  <h3 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 10px", color: "#1e40af", display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className="ms" style={{ fontSize: "18px" }}>support_agent</span> On-Site Coordinator & Contact
                  </h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))", gap: "10px", fontSize: "13px" }}>
                    {coordinator && (
                      <div>
                        <span style={{ color: "#475569", display: "block", fontSize: "11px", fontWeight: 600 }}>Venue Desk Lead</span>
                        <b style={{ color: "#0f172a" }}>{coordinator}</b>
                      </div>
                    )}
                    <div>
                      <span style={{ color: "#475569", display: "block", fontSize: "11px", fontWeight: 600 }}>Crew Support</span>
                      <span style={{ color: "#1e40af", fontWeight: 600 }}>Managed by CrewHub Admin Desk</span>
                    </div>
                    {note && (
                      <div style={{ gridColumn: "1 / -1" }}>
                        <span style={{ color: "#475569", display: "block", fontSize: "11px", fontWeight: 600 }}>On-Site Instructions</span>
                        <span style={{ color: "#1e293b", fontWeight: 500 }}>{note}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ background: "#f8fafc", border: "1px solid var(--line)", borderRadius: "12px", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#e2e8f0", display: "grid", placeItems: "center", color: "#334155" }}>
                      <span className="ms" style={{ fontSize: "20px" }}>contact_support</span>
                    </div>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#111" }}>Need Assistance?</div>
                      <div style={{ fontSize: "12px", color: "var(--muted)" }}>Check in at the Volunteer Desk at {e.v} on reporting time ({e.rep})</div>
                    </div>
                  </div>
                  <span className="tag tg-grey" style={{ margin: 0, fontSize: "12px" }}>Hosted by {e.org}</span>
                </div>
              )}
            </div>
          </div>
          <div className="panel" style={{ marginTop: 16 }}>
            <div className="ph"><h2>Details</h2></div>
            <dl className="kv">
              <dt>Date</dt><dd>{e.d}</dd><dt>Timings</dt><dd>{e.time}</dd><dt>Reporting time</dt><dd>{e.rep}</dd>
              <dt>Venue</dt><dd>{e.v}, {e.city}</dd><dt>Application deadline</dt><dd>{e.dl}</dd>
            </dl>
          </div>
          <div className="panel" style={{ marginTop: 16 }}>
            <div className="ph"><h2>Roles and requirements</h2></div>
            <div className="scroll"><table>
              <thead><tr><th>Role</th><th>Wage</th><th>Primary Crew</th><th>Backup Substitutes</th><th>Availability</th></tr></thead>
              <tbody>{e.jobs.map((j) => (
                <tr key={j.id || j.n}>
                  <td><b>{j.n}</b><br /><span className="sub">{j.req}</span></td>
                  <td>{money(j.w)}/day</td>
                  <td>{j.v} spots</td>
                  <td>
                    {j.sub ? (
                      <span style={{ color: "#4f46e5", fontWeight: 600 }}>
                        {j.sub} backup (paid only if working)
                      </span>
                    ) : (
                      <span style={{ color: "var(--muted)" }}>0</span>
                    )}
                  </td>
                  <td>{j.s ? `${j.s} left` : "Full, waitlist"}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        </div>
        <aside className="panel pad" id="apply">
          <h2 style={{ marginBottom: 12 }}>Apply</h2>
          {mine ? (
            <>
              <p style={{ marginTop: 0 }}>You applied for <b>{mine.job}</b>.</p>
              <p><Badge st={mine.st} />{mine.pos ? ` Waitlist position #${mine.pos}` : ""}</p>
              <Link className="btn sec" href="/worker/applications">View my applications</Link>
            </>
          ) : (
            <>
              <p className="sub" style={{ marginTop: 0 }}>Choose one role. Selection is first come, first served.</p>
              {e.jobs.map((j, i) => (
                <label className="opt" key={j.id || j.n}>
                  <input type="radio" name="job" value={i} checked={pick === i} onChange={() => { setPick(i); setError(""); }} />
                  <span><b>{j.n}</b> · {money(j.w)}/day<small>{j.s ? `${j.s} spots left` : "Full. You will join the waitlist."}</small></span>
                </label>
              ))}
              <p className="er" id="aer">{error}</p>
              <button className="btn" style={{ width: "100%" }} onClick={submit} disabled={submitting}>
                {submitting ? "Applying..." : "Apply"}
              </button>
              <p className="sub" style={{ fontSize: 13 }}>Apply by {e.dl}</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
