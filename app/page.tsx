import Link from "next/link";
import "./landing.css";
import { JOB_CATEGORIES, eventQuery, listPublicEvents } from "@/lib/services/events";
import { readSession, roleHome } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

type SP = Record<string, string | undefined>;

const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));

export default async function Home({ searchParams }: { searchParams: SP }) {
  const session = await readSession();
  const parsed = eventQuery.safeParse(searchParams);
  const filters = parsed.success ? parsed.data : eventQuery.parse({});
  let data: Awaited<ReturnType<typeof listPublicEvents>> | null = null;
  try {
    data = await listPublicEvents(filters);
  } catch (e) {
    console.error("Could not load events", e);
  }
  const link = (page: number) => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.city) p.set("city", filters.city);
    if (filters.category) p.set("category", filters.category);
    p.set("page", String(page));
    return `/?${p.toString()}#events`;
  };

  return (
    <div className="lp">
      <header>
        <div className="wrap nav">
          <Link className="logo" href="/">CrewHub</Link>
          <nav aria-label="Public">
            <a href="#events">Events</a><a href="#how">How it works</a><a href="#trust">Trust and safety</a><a href="#faq">FAQ</a><a href="#contact">Contact</a>
          </nav>
          <span className="sp" />
          {session ? (
            <>
              <Link className="btn" href={roleHome[session.role]}>Dashboard</Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link className="btn ghost" href="/login">Log in</Link>
              <Link className="btn" href="/register">Register</Link>
            </>
          )}
        </div>
      </header>

      <main id="top">
        <div className="wrap">
          <div className="hero-card has-photo">
            <div className="stage" style={{ backgroundImage: "url(/hero.jpg)" }} />
            <div className="shade" />
            <div className="hero-in">
              <p className="kick">Safe event jobs &amp; easy crew hiring</p>
              <h1>Hire event helpers. Get paid safely.</h1>
              <p className="lead">Organizers post event jobs and pay CrewHub upfront when publishing. Volunteers apply, work the event, and CrewHub Admin sends every volunteer their full pay directly.</p>
              <div className="cta">
                <Link className="btn outline" href="/register?role=worker">Join as Volunteer</Link>
                <Link className="btn dark" href="/register?role=organizer">Join as Organizer</Link>
              </div>
              <p className="login">Already a member? <Link href="/login">Log in</Link></p>
            </div>
          </div>
        </div>

        <section id="events">
          <div className="wrap">
            <h2>Upcoming public events</h2>
            <p className="sub">Open roles you can apply for right now.</p>
            <form className="fbar" action="/" method="get" role="search">
              <input name="q" type="search" placeholder="Search events" aria-label="Search events" defaultValue={filters.q} />
              <input name="city" type="search" placeholder="City" aria-label="City" defaultValue={filters.city} />
              <select name="category" aria-label="Category" defaultValue={filters.category ?? ""}>
                <option value="">All categories</option>
                {JOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button className="btn" type="submit">Search</button>
            </form>

            {!data ? (
              <p className="empty">We could not load events right now. Please try again in a moment.</p>
            ) : data.items.length === 0 ? (
              <p className="empty">No events match your search yet. Try a different city or category.</p>
            ) : (
              <>
                <div className="events">
                  {data.items.map((e) => (
                    <article className="ec" key={e.id}>
                      <div className="img">{e.posterUrl && (/^https?:\/\//.test(e.posterUrl) || e.posterUrl.startsWith("/")) && <img src={e.posterUrl} alt={`${e.title} poster`} />}</div>
                      <div className="t"><b>{e.title}</b><span className="pill">Up to ₹{e.maxWage}</span></div>
                      <p className="m">{e.venue}, {e.city} · {fmtDate(e.startsAt)}</p>
                      <Link className="btn" href="/login">Apply</Link>
                    </article>
                  ))}
                </div>
                {data.pages > 1 && (
                  <nav className="pager" aria-label="Pagination">
                    {data.page > 1 && <Link className="btn ghost" href={link(data.page - 1)}>Previous</Link>}
                    <span className="muted" style={{ alignSelf: "center" }}>Page {data.page} of {data.pages}</span>
                    {data.page < data.pages && <Link className="btn ghost" href={link(data.page + 1)}>Next</Link>}
                  </nav>
                )}
              </>
            )}
          </div>
        </section>

        <section id="how" className="alt">
          <div className="wrap">
            <h2>How CrewHub works</h2>
            <p className="sub">Three simple steps from start to finish.</p>
            <div className="grid3">
              <div className="step"><span className="ms i">assignment</span><b>1. Organizers pay and post an event</b><span>Add event details, job roles, and pay volunteer wages + 10% CrewHub fee when publishing. CrewHub keeps the money safe.</span></div>
              <div className="step"><span className="ms i">how_to_reg</span><b>2. Volunteers apply for jobs</b><span>Pick a role you like and apply. If spots are full, you join the waiting list.</span></div>
              <div className="step"><span className="ms i">payments</span><b>3. Work the event and get paid by Admin</b><span>Check in at the event and check out when done. CrewHub Admin sends your full pay directly to your UPI.</span></div>
            </div>
          </div>
        </section>

        <section>
          <div className="wrap two">
            <div><h2>For volunteers</h2><ul><li>Find event jobs near you by job type, date, and city.</li><li>See your status clearly: Confirmed, Waiting List, or Cancelled.</li><li>CrewHub Admin pays your full salary directly to your UPI — zero cuts.</li></ul><p><Link className="btn" href="/register?role=worker">Create volunteer account</Link></p></div>
            <div><h2>For organizers</h2><ul><li>Set job spots, backup helpers, and daily pay for each role.</li><li>Pay volunteer wages + 10% fee once when publishing — Admin pays every volunteer for you.</li><li>If a volunteer cancels, the next person on the waiting list gets the spot.</li></ul><p><Link className="btn ghost" href="/register?role=organizer">Create organizer account</Link></p></div>
          </div>
        </section>

        <section id="trust" className="alt">
          <div className="wrap">
            <h2>Trust and safety</h2>
            <p className="sub">How we keep both organizers and volunteers safe.</p>
            <div className="grid3">
              <div><b>Checked organizers</b><p className="sub" style={{ margin: "6px 0 0" }}>Our team checks new organizer accounts before they post big events.</p></div>
              <div><b>Money saved safely before the event</b><p className="sub" style={{ margin: "6px 0 0" }}>Organizers pay CrewHub before the event begins, so volunteers always get their full pay.</p></div>
              <div><b>Private contact &amp; quick help</b><p className="sub" style={{ margin: "6px 0 0" }}>Personal phone numbers and UPI IDs stay hidden from organizers. Admin is ready to help anytime.</p></div>
            </div>
          </div>
        </section>

        <section id="faq">
          <div className="wrap">
            <h2>Frequently asked questions</h2>
            <div style={{ marginTop: 24, maxWidth: 900 }}>
              <details><summary>How are volunteers picked?</summary><p>Spots are given in order as people apply. Extra applicants are added to a waiting list.</p></details>
              <details><summary>What happens if someone cancels?</summary><p>The next person on the waiting list gets an offer to take the spot.</p></details>
              <details><summary>How do volunteers get paid?</summary><p>Organizers pay CrewHub before publishing the event. After you finish work and check out, CrewHub Admin sends your money directly to your UPI.</p></details>
              <details><summary>Does CrewHub cut money from volunteer pay?</summary><p>No. Organizers pay the 10% service fee separately. Volunteers always get 100% of their promised pay.</p></details>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact">
        <div className="wrap cols">
          <div><strong style={{ fontSize: 20 }}>CrewHub</strong><p style={{ color: "#bbb", maxWidth: "28em" }}>Helping event organizers and volunteers connect safely for concerts, parties, shows, and expos.</p><p style={{ color: "#bbb" }}>Contact: support@crewhub.demo</p></div>
          <div><b>Platform</b><a href="#events">Events</a><a href="#how">How it works</a><a href="#faq">FAQ</a></div>
          <div><b>Account</b><Link href="/login">Log in</Link><Link href="/register">Register</Link></div>
        </div>
      </footer>
    </div>
  );
}
