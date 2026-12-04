# CrewHub — Comprehensive Quality Assurance & Functionality Testing Guide

> **Version:** 1.0  
> **Platform:** Next.js 14 (App Router) + TypeScript + Prisma + MySQL 8  
> **Author:** CrewHub Core Engineering Team  
> **Target Audience:** QA Engineers, Manual Testers, Product Managers, and Stakeholders

---

## 1. Introduction & Architecture Overview

**CrewHub** is an on-demand event workforce management platform connecting event organizers with qualified temporary staff (crew & volunteers). 

### Key Pillars & Business Rules:
1. **Upfront Event Escrow & 10% Platform Fee**: Organizers pay 100% of primary crew wages (into CrewHub Escrow) **plus** a 10% platform fee to CrewHub Admin before publishing an event.
2. **Admin-to-Volunteer Direct UPI Payouts**: CrewHub Admin pays every verified volunteer directly via UPI after check-out (zero deductions from worker wages) and records the transaction UTR.
3. **Anti-Bypass Contact Privacy**: Organizers do not see volunteer personal phone numbers, emails, or UPI IDs, and volunteers do not see organizer phone/email publicly — eliminating off-platform poaching.
4. **Individual 24-Hour Payout SLA**: Triggered automatically when an organizer marks a volunteer as **Checked Out** after shift completion.
5. **Reliability & Discipline Policy**:
   - **Volunteers**: 3 shift cancellations trigger a warning alert; 5 shift cancellations trigger **automatic account suspension**.
6. **Substitute Worker Support**: Every event role includes a backup substitute section. Substitutes are paid only if called in to work.
7. **Event Selector Capsule Bar**: Organizers and Admins can filter crew, funding, and volunteer payouts by individual events or across all events.
8. **Mobile & Device Responsiveness**: Universal adaptive styling down to 320px mobile displays.

---

## 2. Test Environment Setup & Quick Start

### 2.1 Prerequisites
- **Node.js**: v18.17.0+ or v20+
- **MySQL**: 8.0+ running on `localhost:3306` with database `crewhub`
- **Web Browser**: Chrome / Safari / Edge / Firefox (Desktop & Mobile Emulation)

### 2.2 Local Server Launch
Run the following commands in the project directory:

```bash
# 1. Install dependencies (if not done already)
npm install

# 2. Run database migrations
npx prisma migrate dev

# 3. Seed fresh test data (Admin, Organizer, Worker, and Demo Events)
npm run db:seed

# 4. Start local development server
npm run dev
```

Open your browser at: **`http://localhost:3000`**

---

## 3. Pre-Seeded Test Credentials Matrix

| Role | Email | Password | Primary Purpose |
| :--- | :--- | :--- | :--- |
| **Volunteer (Worker)** | `volunteer@crewhub.demo` | `Volunteer@123` | Browsing, applying, substitute roles, attendance check-in, tracking UPI wage payouts, raising disputes. |
| **Event Organizer** | `organizer@crewhub.demo` | `Organizer@123` | Creating events, funding escrow + 10% platform fee on publish, crew selection, checking out crew, tracking Admin payout status. |
| **Super Admin** | `admin@crewhub.demo` | `Admin@123` | Verifying organizer escrow deposits, paying out all volunteers via UPI QR, resolving disputes, user governance. |

> **Note**: You can also register fresh accounts anytime at `http://localhost:3000/register` to test new user flows.

---

## 4. End-to-End Test Scenarios

```mermaid
flowchart TD
    A["1. Organizer Creates Event<br/>(Roles + Substitutes)"] --> B["2. Organizer Funds Escrow + 10% Fee<br/>(Pays CrewHub Admin Upfront on Publish)"]
    B --> C["3. Event Becomes PUBLISHED"]
    C --> D["4. Volunteer Browses & Applies<br/>(Contacts Masked Off-Platform)"]
    D --> E["5. Organizer Confirms Crew<br/>(Assigns Positions)"]
    E --> F["6. Event Day: Check-In & Check-Out<br/>(Check-Out Queues Volunteer for Payout)"]
    F --> G["7. Admin Direct UPI Payout<br/>(Admin pays 100% wages to Volunteer + UTR)"]
    G --> H["8. Volunteer Confirms Receipt<br/>(Or Raises Dispute)"]
    H --> I["9. Organizer & Admin Audit<br/>(Escrow Verified, Payouts Settled)"]
```

---

## 5. Test Suite: Role-by-Role Test Cases

### Suite 1: Authentication & Access Control (All Roles)

| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | User Registration | 1. Go to `/register`<br/>2. Select role (`Worker` or `Organizer`)<br/>3. Enter valid name, email, password<br/>4. Submit | Account created; user redirected to role-specific dashboard with active session cookie. | [ ] |
| **TC-AUTH-02** | User Login | 1. Go to `/login`<br/>2. Enter valid test credentials<br/>3. Submit | Successful login; redirected to `/worker`, `/organizer`, or `/admin`. | [ ] |
| **TC-AUTH-03** | Invalid Login Handling | 1. Enter wrong password or unregistered email<br/>2. Submit | Clear error message displayed; access rejected without crash. | [ ] |
| **TC-AUTH-04** | Role-Based Access Guards | 1. Log in as `volunteer@crewhub.demo`<br/>2. Manually navigate to `/admin` or `/organizer` | Server middleware/API checks reject access with 403 / redirect to `/worker`. | [ ] |
| **TC-AUTH-05** | Suspended Account Lockout | 1. Have admin suspend an account<br/>2. Attempt to log in with that account | Login blocked with `"This account is suspended. Contact support."` (403 Forbidden). | [ ] |

---

### Suite 2: Volunteer / Worker Workflows (`/worker`)

#### A. Discovery & Application
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-VOL-01** | Event Browsing & Filters | 1. Go to `/worker?tab=events`<br/>2. Filter by category pills (e.g. `Concert`, `Exhibition`, `Party`)<br/>3. Search by keyword (e.g. "Music")<br/>4. Use city/distance selector | Event list updates in real-time according to selected filters. | [ ] |
| **TC-VOL-02** | View Event Details | 1. Click on an event card (e.g. "Music Concert") | Event Drawer / Details view opens showing date, venue, city, description, shift timings, wage per day, and eligibility. | [ ] |
| **TC-VOL-03** | Primary Role Application | 1. Open event details<br/>2. Select an open job role (e.g. "Crowd management" - ₹450)<br/>3. Click "Apply Now" | Application status becomes `PENDING` or `CONFIRMED`; event appears in "My Shifts". | [ ] |
| **TC-VOL-04** | Substitute Role Application | 1. Apply for a backup substitute role | Clear disclaimer shown: *"Substitutes are standby crew paid only if primary drops out and you work the shift."* Application logged with substitute indicator. | [ ] |

#### B. Shifts & Reliability Discipline (Cancellation Policy)
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-VOL-05** | View My Shifts | 1. Go to `/worker?tab=applications`<br/>2. Toggle between tabs: `Active`, `Confirmed`, `Past` | User's applied shifts appear with accurate badges (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`). | [ ] |
| **TC-VOL-06** | Normal Shift Cancellation (1st & 2nd) | 1. On an active application, click "Cancel Shift"<br/>2. Confirm modal | Shift status changes to `CANCELLED`. Cancellation count increments silently without suspension. | [ ] |
| **TC-VOL-07** | **3rd Cancellation: Warning Notification** | 1. Cancel a 3rd confirmed shift | A high-priority warning notification is delivered to `/worker?tab=notifications`: *"Notice: 3 shift cancellations recorded. 5 cancellations will lead to account suspension."* | [ ] |
| **TC-VOL-08** | **5th Cancellation: Auto-Suspension** | 1. Cancel a 5th confirmed shift | **Discipline policy triggers**: Worker status is immediately set to `SUSPENDED`. Next page load / API call returns 403 Forbidden; user cannot apply for new shifts. | [ ] |

#### C. Payments & Payout Tracking
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-VOL-09** | Worker Payments Dashboard | 1. Go to `/worker?tab=payments`<br/>2. Check financial summary | Displays total earned, pending settlements, and individual event payout cards. | [ ] |
| **TC-VOL-10** | Verify Payout Status & UTR | 1. Inspect an event where the organizer recorded payment | Card shows status `RECORDED`, amount (100% of wage), timestamp, and the organizer's UTR reference number (e.g. `UPI9921001834`). | [ ] |
| **TC-VOL-11** | Confirm Payment Receipt | 1. Click "Confirm Received" button on a `RECORDED` payment | Status transitions to `CONFIRMED`. Earnings metric updates. | [ ] |
| **TC-VOL-12** | Raise Payment Dispute | 1. On a payment with issues, click "Raise Dispute"<br/>2. Enter dispute description (e.g. "Received ₹350 instead of ₹450")<br/>3. Submit | Status changes to `DISPUTED`. Case is immediately flagged on the Admin Dashboard for investigation. | [ ] |

---

### Suite 3: Event Organizer Workflows (`/organizer`)

#### A. Event Creation & Upfront Escrow + 10% Fee Gate
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-01** | "+ New Event" Button Styling | 1. Go to `/organizer?tab=overview`<br/>2. Inspect the "+ New Event" capsule button | Clean pill design (`#111111`), text has **no underline** under any state (normal, hover, active). | [ ] |
| **TC-ORG-02** | Create Event with Substitute Roles | 1. Click "+ New Event" or go to `/organizer?tab=create`<br/>2. Fill Event Title, Category, City, Venue, Dates<br/>3. Add a Job Role (e.g. "Stage Support", 5 vacancies, ₹500/day)<br/>4. Specify backup substitute capacity (e.g. 2 backup spots)<br/>5. Save as Draft | Event saved with status `DRAFT`. Total wage escrow is `5 * 500 = ₹2,500`, 10% fee is `₹250`, total upfront deposit = `₹2,750`. | [ ] |
| **TC-ORG-03** | **Upfront Escrow + Fee Gate** | 1. Attempt to publish the draft event or create as Published | Modal prompts for **₹2,750** (`₹2,500` payroll escrow + `₹250` platform fee) with live Admin UPI QR code & UTR input before publishing. | [ ] |
| **TC-ORG-04** | Fund & Publish Event | 1. Enter UPI UTR (or click "Autofill Demo UTR")<br/>2. Click "Verify Payment & Publish Event" | Funding status is saved as `PAID` (`ESCROW FUNDED`). Event becomes `PUBLISHED` and visible to volunteers. | [ ] |

#### B. Crew Management, Privacy & Attendance
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-05** | **Anti-Bypass Contact Masking** | 1. Go to `/organizer?tab=crew` and `/organizer?tab=attendance` | Organizer sees Volunteer Name, City, Skills, and Role — personal Phone, Email, and UPI ID are hidden (`Contact & payout managed via CrewHub`). | [ ] |
| **TC-ORG-06** | Confirm / Accept Volunteers | 1. Click "Confirm" on an applicant | Applicant status changes to `CONFIRMED`. Worker receives confirmation notification. | [ ] |
| **TC-ORG-07** | Substitute Activation | 1. If a primary worker cancels or fails to show up, confirm a standby substitute | Substitute receives assignment notification. | [ ] |
| **TC-ORG-08** | Mark Check-In | 1. Go to `/organizer?tab=attendance`<br/>2. Select event<br/>3. Click "Check In" next to a confirmed worker | Worker attendance status changes to `CHECKED_IN` with timestamp. | [ ] |
| **TC-ORG-09** | **Mark Check-Out & Queue Admin Payout** | 1. On a checked-in worker, click "Check Out" | Worker status becomes `CHECKED_OUT`. Queues the volunteer in the Admin Payout Console for 24-hour payout SLA. | [ ] |

#### C. Event Escrow Ledger & Admin Payout Tracker
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-10** | Event Funding & Escrow Tab | 1. Go to `/organizer?tab=payments`<br/>2. Inspect `Event Funding & Escrow` tab | Lists Crew Payroll Escrow, 10% Platform Fee, Total Deposited, and UTR Reference per event. | [ ] |
| **TC-ORG-11** | Admin Volunteer Payout Status Sub-Tab | 1. Click `Admin Volunteer Payout Status` sub-tab<br/>2. Filter by event capsule pills | Shows read-only payout tracking (`Handled by Admin` / `Sent by Admin` / `Settled`) with NO volunteer UPI or direct pay buttons. | [ ] |

---

### Suite 4: Super Admin Workflows (`/admin`)

| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ADM-01** | Escrow & Platform Fee Audit | 1. Go to `/admin?tab=finance`<br/>2. Click `Organizer Event Funding` sub-tab | Displays total Escrow Held (`baseAmount`), 10% Fee Collected, Pending Deposits, and UTR receipts. | [ ] |
| **TC-ADM-02** | **Admin Pay Out Volunteer (UPI QR Modal)** | 1. Under `/admin?tab=finance` -> `Volunteer Payouts`, find a checked-out volunteer<br/>2. Verify `Escrow Funded ✓` badge and Volunteer's Real UPI ID<br/>3. Click `Pay Volunteer (UPI)`<br/>4. Scan QR or enter UTR and submit | Generates live UPI QR for 100% of worker's wage, records UTR, sets status to `RECORDED`, and notifies volunteer immediately. | [ ] |
| **TC-ADM-03** | Dispute Resolution Center | 1. Navigate to `/admin?tab=support`<br/>2. Select a disputed or overdue payout<br/>3. Click "Resolve Dispute" or "Pay via UPI" | Admin can disburse/resolve disputes and confirm payout completion. | [ ] |
| **TC-ADM-04** | Volunteer Cancellation Audit | 1. Go to Users -> Volunteers tab | Displays cancellation counters (`3/5 Warning`, `5/5 Auto-Suspended`). | [ ] |
| **TC-ADM-05** | Manual User Suspension / Reactivation | 1. Click "Suspend" / "Reactivate" on any user | Account status updates cleanly with notification. | [ ] |
| **TC-ADM-06** | Event Moderation | 1. Go to `/admin?tab=events`<br/>2. Suspend or publish an event | Event status updates immediately. | [ ] |
| **TC-ADM-07** | Support Tickets | 1. Go to `/admin?tab=support`<br/>2. Update ticket status (`IN_PROGRESS`, `RESOLVED`) | Ticket status updates and saves. | [ ] |

---

### Suite 5: Universal Device Responsiveness & Layout Testing

| Test ID | Viewport / Device | Components to Inspect | Expected Behavior | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-RES-01** | Mobile (320px - 375px)<br/>*iPhone SE* | - Floating PillNav (`.pill-nav`)<br/>- Event Capsule Bar<br/>- UPI Payment Modal<br/>- Header / Navigation | - No horizontal page overflow (`overflow-x: hidden`).<br/>- PillNav icons fit cleanly (`36px - 42px` width).<br/>- Capsule bar scrolls horizontally with smooth touch scrolling.<br/>- Modals adapt within screen (`calc(100vh - 32px)` max height). | [ ] |
| **TC-RES-02** | Mobile (390px - 430px)<br/>*iPhone 14/15, Pixel* | - Event detail cards<br/>- Attendance check-in buttons<br/>- Stat pills strip | - Elements wrap naturally; touch targets >= 44px.<br/>- Stat pills show 2 per row or stack cleanly. | [ ] |
| **TC-RES-03** | Tablet (768px - 1024px)<br/>*iPad Mini / Air* | - Admin tables<br/>- Organizer Overview grid<br/>- Crew applicant cards | - 2-column card layouts.<br/>- Tables scroll horizontally inside container without breaking page margins. | [ ] |
| **TC-RES-04** | Desktop (1280px - 1920px)<br/>*Full Monitor* | - Full dashboard views<br/>- Multi-column metric cards<br/>- Modal centering | - Centered container (`max-width: 1200px` - `1400px`).<br/>- Crisp typography and proper backdrop blur effects. | [ ] |

---

## 6. Automated Testing & Code Verification

You can run automated test suites anytime from the command line:

```bash
# Run all Vitest unit tests (Discipline, Payments, Location, Validation)
npm test

# Run TypeScript static analysis (Verify 0 compiler errors)
npx tsc --noEmit
```

### Automated Test Coverage Highlights:
- **`tests/payments.test.ts`**:
  - Calculates 10% platform fee on variable worker wage budgets.
  - Verifies 24-hour worker payment deadline window calculation.
  - Enforces organizer publishing restriction when overdue payments exist.
- **`tests/discipline.test.ts`**:
  - Validates warning notification trigger on 3rd volunteer cancellation.
  - Validates automated account suspension on 5th volunteer cancellation.
  - Checks organizer suspension rules for overdue payments.
- **`tests/validation.test.ts`**: Validates form inputs, wages, and date constraints.
- **`tests/location.test.ts`**: Tests geocoding and reverse location calculations.

---

## 7. QA Bug Reporting Template

When logging an issue found during testing, please use this standardized format:

```markdown
### Bug Title: [Brief 1-line description]

- **Role**: [Worker / Organizer / Admin]
- **Page URL**: (e.g. `/organizer?tab=payments`)
- **Device / Viewport**: (e.g. Desktop Chrome 1920x1080 / Mobile iPhone 14 390px)
- **Pre-Conditions**: (e.g. Logged in as `organizer@crewhub.demo`, event has checked-out workers)

#### Steps to Reproduce:
1. Navigate to ...
2. Click on ...
3. Enter ...
4. Click Submit

#### Expected Behavior:
[What should have happened according to specification]

#### Actual Behavior:
[What actually happened, including any console errors or screenshots]

#### Severity:
[ ] Critical (Blocks core flow: payment, publishing, login)
[ ] Major (Feature works partially or incorrect calculation)
[ ] Minor (Styling, alignment, minor UX glitch)
```

---

## 8. Tester Sign-Off Checklist

Before releasing or delivering the build, verify all items:

- [ ] All 3 roles can log in and log out smoothly.
- [ ] Upfront Payroll Escrow + 10% Platform Fee is calculated accurately and collected prior to event publishing.
- [ ] Personal phone numbers, emails, and UPI IDs are masked from Organizers to prevent off-platform bypass.
- [ ] Substitute worker section displays clear standby payment rules.
- [ ] Worker Check-Out initiates the 24-hour Admin payout SLA countdown.
- [ ] Organizer can track escrow funding and Admin volunteer payout statuses by event pills.
- [ ] Admin can pay any volunteer directly via dynamic UPI QR modal under `/admin?tab=finance` -> `Volunteer Payouts`.
- [ ] Entering UTR updates payment to `RECORDED`, and worker can confirm receipt or dispute.
- [ ] 3 volunteer cancellations trigger a warning alert; 5 cancellations trigger auto-suspension.
- [ ] Admin can view escrow/fees, resolve disputes, and manually suspend/reactivate users.
- [ ] Mobile viewports (down to 320px) show no horizontal body overflow.
- [ ] `npm test` passes with 18/18 tests green and `npx tsc --noEmit` exits with 0 errors.