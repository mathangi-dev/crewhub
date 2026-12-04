# CrewHub — Comprehensive Quality Assurance & Functionality Testing Guide

> **Version:** 1.0  
> **Platform:** Next.js 14 (App Router) + TypeScript + Prisma + MySQL 8  
> **Author:** CrewHub Core Engineering Team  
> **Target Audience:** QA Engineers, Manual Testers, Product Managers, and Stakeholders

---

## 1. Introduction & Architecture Overview

**CrewHub** is an on-demand event workforce management platform connecting event organizers with qualified temporary staff (crew & volunteers). 

### Key Pillars & Business Rules:
1. **Saved Payments & 10% Service Fee**: Organizers pay 100% of volunteer wages **plus** a 10% CrewHub service fee before publishing an event. CrewHub saves this money safely.
2. **Admin Pays All Volunteers via UPI**: CrewHub Admin pays every volunteer directly via UPI after they check out (zero cuts from volunteer pay) and saves the transaction UTR number.
3. **Private Contact Details**: Organizers do not see volunteer personal phone numbers, emails, or UPI IDs, and volunteers do not see organizer phone/email publicly — keeping everyone safe inside CrewHub.
4. **24-Hour Pay Time**: Starts automatically when an organizer marks a volunteer as **Checked Out** after the event.
5. **Reliability & Discipline Rules**:
   - **Volunteers**: 3 cancellations trigger a warning alert; 5 cancellations trigger **automatic account pause**.
6. **Backup Helpers**: Every event role can include backup helpers. Backup helpers are paid only if they actually work at the event.
7. **Searchable Event Select**: Organizers and Admins can type in the event search bar and choose matching events directly from the dropdown options.
8. **Mobile & Device Friendly**: Clean layout works smoothly on phones down to 320px width.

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
| **Event Organizer** | `organizer@crewhub.demo` | `Organizer@123` | Creating events, paying volunteer pay + 10% fee on publish, picking crew, marking check-out, tracking Admin payments. |
| **Super Admin** | `admin@crewhub.demo` | `Admin@123` | Checking organizer saved payments, paying all volunteers via UPI QR, fixing payment issues, managing users. |

> **Note**: You can also register fresh accounts anytime at `http://localhost:3000/register` to test new user flows.

---

## 4. End-to-End Test Scenarios

```mermaid
flowchart TD
    A["1. Organizer Creates Event<br/>(Roles + Backup Helpers)"] --> B["2. Organizer Pays CrewHub on Publish<br/>(Volunteer Pay + 10% Fee)"]
    B --> C["3. Event Becomes PUBLISHED"]
    C --> D["4. Volunteer Browses & Applies<br/>(Phone & UPI Kept Private)"]
    D --> E["5. Organizer Confirms Crew<br/>(Assigns Spots)"]
    E --> F["6. Event Day: Check-In & Check-Out<br/>(Check-Out Marks Ready for Pay)"]
    F --> G["7. Admin Pays Volunteer via UPI<br/>(Admin Sends 100% Pay + Enters UTR)"]
    G --> H["8. Volunteer Confirms Receipt<br/>(Or Asks for Help)"]
    H --> I["9. Organizer & Admin View<br/>(All Payments Paid)"]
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
| **TC-VOL-04** | Backup Role Application | 1. Apply for a backup helper role | Clear note shown: *"Backup helpers are paid only if they work at the event."* | [ ] |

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

#### A. Event Creation & Upfront Payment
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-01** | "+ New Event" Button Styling | 1. Go to `/organizer?tab=overview`<br/>2. Inspect the "+ New Event" capsule button | Clean pill design (`#111111`), text has **no underline** under any state (normal, hover, active). | [ ] |
| **TC-ORG-02** | Create Event with Backup Helpers | 1. Click "+ New Event" or go to `/organizer?tab=create`<br/>2. Fill Event Title, Category, City, Venue, Dates<br/>3. Add a Job Role (e.g. "Stage Support", 5 spots, ₹500/day)<br/>4. Add backup helpers (e.g. 2 backup spots)<br/>5. Save as Draft | Event saved with status `DRAFT`. Volunteer pay is `5 * 500 = ₹2,500`, 10% fee is `₹250`, total to pay = `₹2,750`. | [ ] |
| **TC-ORG-03** | **Pay CrewHub Before Publish** | 1. Attempt to publish the draft event or create as Published | Modal asks for **₹2,750** (`₹2,500` volunteer pay + `₹250` CrewHub fee) with live Admin UPI QR code & UTR box before publishing. | [ ] |
| **TC-ORG-04** | Pay & Publish Event | 1. Enter UPI UTR (or click "Autofill Demo UTR")<br/>2. Click "Verify Payment & Publish Event" | Payment status is saved as `PAID`. Event becomes `PUBLISHED` and visible to volunteers. | [ ] |

#### B. Crew Management, Privacy & Attendance
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-05** | **Private Volunteer Contacts** | 1. Go to `/organizer?tab=crew` and `/organizer?tab=attendance` | Organizer sees Volunteer Name, City, Skills, and Role — personal Phone, Email, and UPI ID stay hidden (`Contact & payout managed via CrewHub`). | [ ] |
| **TC-ORG-06** | Confirm / Accept Volunteers | 1. Click "Confirm" on an applicant | Applicant status changes to `CONFIRMED`. Worker receives confirmation notification. | [ ] |
| **TC-ORG-07** | Backup Helper Activation | 1. If a primary volunteer cancels or fails to show up, confirm a backup helper | Backup helper receives assignment notification. | [ ] |
| **TC-ORG-08** | Mark Check-In | 1. Go to `/organizer?tab=attendance`<br/>2. Select event<br/>3. Click "Check In" next to a confirmed volunteer | Volunteer attendance changes to `CHECKED_IN` with time. | [ ] |
| **TC-ORG-09** | **Mark Check-Out & Start Pay** | 1. On a checked-in volunteer, click "Check Out" | Status becomes `CHECKED_OUT`. Marks the volunteer ready for Admin to pay within 24 hours. | [ ] |

#### C. Saved Payments & Volunteer Pay Tracker
| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ORG-10** | Event Saved Payments Tab | 1. Go to `/organizer?tab=payments`<br/>2. Inspect `Event Saved Payments` tab | Lists Volunteer Pay (Saved), 10% CrewHub Fee, Total Paid, and UTR Reference per event. | [ ] |
| **TC-ORG-11** | Volunteer Pay Status Sub-Tab | 1. Click `Volunteer Pay Status` sub-tab<br/>2. Type in the Select Event search bar and pick an event from the dropdown options | Shows read-only payment tracking (`Waiting for Admin` / `Sent by Admin` / `Paid`) with NO volunteer UPI or direct pay buttons. | [ ] |

---

### Suite 4: Super Admin Workflows (`/admin`)

| Test ID | Test Scenario | Steps to Execute | Expected Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- |
| **TC-ADM-01** | Saved Event Payments Check | 1. Go to `/admin?tab=finance`<br/>2. Click `Saved Event Payments` sub-tab | Displays total Saved Payments, 10% CrewHub Fee Collected, Unpaid events, and UTR receipts. | [ ] |
| **TC-ADM-02** | **Admin Pay Volunteer (UPI QR Modal)** | 1. Under `/admin?tab=finance` -> `Pay Volunteers`, find a checked-out volunteer<br/>2. Verify `Event Paid ✓` badge and Volunteer's UPI ID<br/>3. Click `Pay Volunteer (UPI)`<br/>4. Scan QR or enter UTR and submit | Shows live UPI QR for 100% of worker's pay, saves UTR, marks as `Sent`, and notifies volunteer right away. | [ ] |
| **TC-ADM-03** | Payment Help Center | 1. Navigate to `/admin?tab=support`<br/>2. Select a late or disputed payment<br/>3. Click "Resolve Dispute" or "Pay via UPI" | Admin can pay or fix any payment problem. | [ ] |
| **TC-ADM-04** | Volunteer Cancellation Check | 1. Go to Manage Users -> Volunteers tab | Shows cancellation counters (`3/5 Warning`, `5/5 Auto-Suspended`). | [ ] |
| **TC-ADM-05** | Manual User Pause / Reactivate | 1. Click "Suspend" / "Reactivate" on any user | Account status updates cleanly with notification. | [ ] |
| **TC-ADM-06** | Manage Events | 1. Go to `/admin?tab=events`<br/>2. Suspend or publish an event | Event status updates immediately. | [ ] |
| **TC-ADM-07** | Support Messages | 1. Go to `/admin?tab=support`<br/>2. Update ticket status (`IN_PROGRESS`, `RESOLVED`) | Ticket status updates and saves. | [ ] |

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
- [ ] Volunteer pay + 10% CrewHub fee is calculated accurately and paid prior to event publishing.
- [ ] Personal phone numbers, emails, and UPI IDs stay hidden from Organizers.
- [ ] Backup helper section shows clear payment rules ("paid only if working").
- [ ] Volunteer Check-Out starts the 24-hour Admin payment timer.
- [ ] Organizer can track saved event payments and Admin payment status using the searchable event select bar.
- [ ] Admin can pay any volunteer directly via UPI QR modal under `/admin?tab=finance` -> `Pay Volunteers`.
- [ ] Entering UTR updates payment to `Sent` (`RECORDED`), and volunteer can confirm receipt or ask for help.
- [ ] 3 volunteer cancellations trigger a warning alert; 5 cancellations trigger auto-pause.
- [ ] Admin can view saved payments/fees, fix disputes, and pause/reactivate users.
- [ ] Mobile screens (down to 320px) show no horizontal page scroll.
- [ ] `npm test` passes with 18/18 tests green and `npx tsc --noEmit` exits with 0 errors.