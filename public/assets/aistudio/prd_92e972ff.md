# Football Class Booking App: Product Requirements Document

**Version 1.0 (final for build)** · 4 December 2026 · Owner: Shermon

All 26 open items from the draft are now decided and applied in this document; none block the build. Decisions are recorded in section 11 and Appendix A. Five points where the draft answers conflicted or left a gap were settled with the assumptions listed in section 11.1, so the owner can confirm them quickly.

| | |
|---|---|
| **Status** | Final for build. |
| **Decisions** | All 25 draft questions answered (Q11 resolved as O11, Q25 as O7). All 26 open items decided (section 11). |
| **Before launch** | A Singapore lawyer reviews the privacy policy, parental consent wording, risk acknowledgement and refund terms. |

---

## 1. Overview

A mobile-first web app for a single football academy. Players buy class packages and book sessions that match their competency level. Coaches see their assigned classes, rosters and players' health notes, and take attendance. The Admin/Owner runs classes, venues, coaches, packages, payments and reports.

**Problem.** Small football academies often take bookings over WhatsApp or spreadsheets. That makes it hard to prevent over-booking, keep players in classes that suit their level, track package credits and expiry, and keep proper PDPA consent records.

**Who uses it.** Mostly adults (18 and above). Players aged 14 to 17 can join with a parent or guardian who owns the account and gives consent.

### Goals

- Players can find, book, change and cancel sessions on their own, 24/7.
- Every booking is checked against the player's package and competency level before it is confirmed.
- Coaches can open a class, see who is coming with their photo, level and health notes, and take attendance in under a minute.
- Every competency change is traceable: who changed it, when, and why.
- Signup captures PDPA consent, parental consent where needed, the health declaration and the risk acknowledgement, each with a timestamped record.
- The Admin/Owner can see attendance and revenue per class and per player, exportable to Excel (Phase 2).

### Non-goals for this version

- Running multiple academies or franchises.
- Payroll or coach commission.
- Team management, league fixtures or match scheduling.
- Unlimited packages (credit and trial packages only).

### Success measures

| Measure | Why it matters | Target |
|---|---|---|
| Bookings made without coach or admin help | Shows self-service works | Set after the first month of live data |
| No-show rate | Attendance discipline | Set after the first month of live data |
| Packages renewed before expiry | Revenue retention | Set after the first month of live data |
| Ineligible bookings that got through | Should never happen | 0 |

---

## 2. Users and roles

Four roles. The **Admin/Owner** sets up the academy; **Coaches** run the sessions they are assigned to; **Players** book; a **Parent/guardian** holds the account for a player aged 14 to 17.

| Capability | Player (18+) | Parent (for 14–17) | Coach | Admin/Owner |
|---|---|---|---|---|
| View sessions; book, amend, cancel own bookings | Yes | Yes, for their child | No | No |
| Book or cancel on a player's behalf | No | No | Yes | Yes |
| Buy packages; view own packages | Yes | Yes, for their child | No | No |
| Update own health conditions and photo | Yes | Yes, for their child | No | Yes |
| Request a package freeze for injury | Yes | Yes, for their child | No | No |
| Appeal own competency level | Yes | Yes, for their child | No | No |
| See assigned classes, rosters, photos and health notes | No | No | Assigned classes only | All |
| Take attendance | No | No | Yes | Yes |
| Approve appeals; set competency directly | No | No | Yes (any coach) | Yes |
| Cancel a session for weather or venue | No | No | Yes (assigned coach) | Yes |
| Create, edit, delete categories | No | No | No | Yes |
| Create, edit, delete classes and sessions; assign coaches | No | No | No | Yes |
| Manage venues | No | No | No | Yes |
| Create package types and prices; approve freezes; extend packages | No | No | No | Yes |
| Record payments (receipt emailed automatically) | No | No | No | Yes |
| Create and deactivate coach accounts | No | No | No | Yes |
| Close, block or archive a player | No | No | No | Yes |
| Reports, exportable to Excel (Phase 2) | No | No | No | Yes |
| Handle PDPA access, correction and deletion requests | Request | Request | No | Yes |

A coach can add a walk-in only if the player has a valid package; a credit is used.

---

## 3. Core concepts and data model

A **Category** holds many **Classes**. Each Class has one required competency level, one or more assigned coaches and many **Sessions** (dated slots) at a **Venue**. Players book Sessions using credits from a **Player Package**.

The starting categories are **Trainings**, **Friendlies** and **Leagues**. Admin can add or edit categories.

Credits come in two types. A **Class credit** books sessions in Trainings. A **Games credit** books sessions in Friendlies and Leagues. Each category is tied to one credit type.

Example: Category "Trainings" → Class "First Touch and Passing" (level: Intermediate, coach: Daniel) → Sessions "Sat 10 Jan, 9:00–10:30, Pitch A, 16 places", "Sat 17 Jan, 9:00–10:30, Pitch A, 16 places".

| Entity | Key fields | Notes |
|---|---|---|
| Account | email (login ID, unique), password hash, role, status, created at | Belongs to the adult player, or to the parent of a 14–17 player. One parent account can hold several children. |
| Player profile | account, name, date of birth, sex (optional), phone, emergency contact, photo, health conditions, competency level, proposed level, status (active, blocked, archived, closed) | Player name can differ from the account holder's. Sex is used for changing-room planning and reporting only. Photo is required before the first class. |
| Health update log | player, condition text, updated by, updated at | Players can update conditions any time (e.g. a new injury). |
| Competency level | name, rank | Beginner (1), Intermediate (2), Advanced (3). |
| Category | name, description, credit type (class or games), active flag | Each Class belongs to exactly one Category. |
| Class | name, category, description, competency level, assigned coach(es), default venue, default capacity | A template; holds no dates. No age group. |
| Venue | name, address, active flag | Fixed list managed by Admin. |
| Session (slot) | class, date, start and end time, venue, capacity, coach, status (scheduled, cancelled, completed) | The bookable unit. Two sessions cannot use the same venue at overlapping times. |
| Package type | name, kind (credits, trial), credit type (class or games), number of credits, price, validity, active flag | Created by Admin. |
| Player package | player, package type, purchase date, first class date, expiry date, credits left, status (active, frozen, expired, used up) | Expiry rule in BR-9. |
| Package freeze | player package, start date, end date, reason, medical certificate (file), requested by, approved by | Injury only. Admin approves; up to 2 months per package. Certificate visible to Admin only. |
| Payment | player package, amount, method (card, PayNow), reference, recorded by, receipt number, receipt sent at | No cash. Receipt emailed automatically. |
| Booking | player, session, package used, booked by (self, parent, coach, admin), assessment flag, status (confirmed, cancelled, late-cancelled, cancelled by academy), booked at, cancelled at | One active booking per player per session. |
| Waitlist entry (Phase 2) | session, player, position, status (waiting, promoted, removed) | Player sees their queue number. |
| Attendance | booking, status (present, late, absent), method (manual, photo), marked by, verified by, marked at | Editable until 48 hours after the session ends. |
| Competency appeal | player, current level, requested level, reason (text), status, decided by, coach note, decided at | Approval changes the level permanently. |
| Competency change log | player, old level, new level, source (appeal, manual, first-class assessment), changed by, note, timestamp | Audit trail. |
| Consent record | account, player, document type (privacy policy, risk acknowledgement, health declaration, parental consent, marketing), version, accepted by, accepted at, device | Proof of consent under PDPA. |

---

## 4. Player features

Eight features. For a player aged 14 to 17, the parent does all of these from their account on the player's behalf.

### ST-1 View available sessions

- Filter by category, class, date range, venue and level.
- Each session shows class, coach, date, time, venue, places left and required level.
- Sessions above the player's level show as locked, with the reason ("Intermediate level required") and a link to appeal.
- Full sessions show "Full". In Phase 2 they also show a Join waitlist button.
- Sessions starting within 24 hours show "Booking closed".

### ST-2 Book a session

- The six checks in section 7 run before confirming.
- On success: one credit of the matching type is taken from the package expiring soonest, places left drops by one, and a confirmation email is sent.
- On failure: one plain message says which check failed and what to do next.

### ST-3 Amend or cancel a booking

- Cancel 24 hours or more before start: credit returned.
- Cancel less than 24 hours before start: late cancellation; the credit is lost.
- Amend = move to another session, at least 24 hours before both the old and new session. Any session the player is eligible for qualifies, not only the same class. The new session must pass all checks; the old place is released only if the new booking succeeds.
- Both actions send an email and are logged.

### ST-4 Buy a package

- Shows active package types: Class credit packages, Games credit packages and, for new players, a discounted paid trial.
- Payment by credit card or PayNow only; no cash.
- MVP: the player pays by PayNow QR or card link outside the app. Admin records the payment, and the package is activated and the receipt emailed. Phase 2 adds in-app payment.
- Credits can be used for any level, one credit per session, within their credit type.
- No refunds once purchased, except where the academy cancels a whole class run.

### ST-5 View current packages

- Each package shows its credit type, credits left (and credits tied up in upcoming bookings), purchase date, first class date and expiry date.
- Before the first class, the expiry date shows as provisional (purchase date + 4 months).
- Packages expiring within 14 days are highlighted; frozen packages show the freeze dates.
- Expired and used-up packages sit in a history tab.

### ST-6 My bookings and waitlists

One list of upcoming and past bookings with attendance status. In Phase 2 it also shows waitlist entries with the player's queue number (e.g. "You are 2nd in line").

### ST-7 Appeal my competency level

- Form: requested level and a text reason. No attachments.
- One open appeal at a time.
- The player sees the status and the coach's note; on approval the level changes permanently.

### ST-8 Profile, photo and health

- Player can update health conditions any time, e.g. after an injury; coaches see the latest version on their class page.
- Player can upload or change their profile photo. The photo is required before the first class; Admin can replace it.
- Player can request a package freeze for injury from here, attaching a medical certificate.

---

## 5. Coach interface

Coaches do not create or edit classes; the Admin/Owner does, and assigns coaches to them. A coach's interface is built around the classes they are assigned.

### CO-1 My assigned classes

A summary list of the coach's upcoming sessions: class, date, time, venue, places booked against capacity, and a flag if any booked player has a health condition or a pending level proposal.

### CO-2 Class page

- Number of attendees booked (and, in Phase 2, on the waitlist).
- For each attendee: photo, name, competency level, any proposed higher level, and medical conditions (if any).
- Emergency contacts one tap away.

### CO-3 Take attendance

- Manual: one tap per player: present, late, absent. Opens from 30 minutes before start.
- Photo (Phase 2): upload a group photo; the system suggests who is present and the coach confirms or corrects each name.
- Attendance can be edited until 48 hours after the session ends; after that only Admin can change it.
- Absent (no-show) loses the credit.

### CO-4 Book or cancel on a player's behalf

Same checks and cut-offs as a player booking; the booking records who made it. A walk-in is allowed only if the player has a valid package; a credit is used.

### CO-5 Review competency appeals and assess new players

- Queue of pending appeals; approve or reject, with a note sent to the player. Any coach can decide any appeal.
- New players who proposed a higher level at signup are flagged on the class page; after the first class the coach confirms or declines the proposed level.

### CO-6 Change a player's level directly

The coach picks the new level and writes a note. The player is notified by email with the note. The change is logged. If the player is now below the level of classes they have booked, those bookings are cancelled (BR-15).

### CO-7 Cancel a session for weather or venue reasons

Lightning alerts in Singapore regularly stop outdoor play. One action cancels the session, returns everyone's credit and emails them. The assigned coach or Admin can do this.

---

## 6. Admin/Owner interface

The Admin/Owner can do everything a coach can, plus the following.

| Feature | What it does |
|---|---|
| AD-1 Classes and sessions | Create a class (name, category, level, description, default venue, capacity). Add sessions one by one or as a weekly repeat with exceptions such as public holidays. Edit or delete; deleting a session with bookings first shows the count, then cancels them, returns credits and emails players. Raising a class's level cancels bookings of players now below it (BR-15). Records with past bookings are archived, not deleted. |
| AD-2 Assign coaches | Assign one or more coaches to a class; override the coach for a single session. |
| AD-3 Coach accounts | Create, edit and deactivate coach accounts. Coaches can be added at any time as the academy grows. |
| AD-4 Venues | Maintain the fixed list of venues. The system refuses a session that overlaps another session at the same venue. |
| AD-5 Packages and pricing | Create Class credit, Games credit and trial package types with prices. Approve injury freezes (up to 2 months per package, medical certificate required) and extend a player's package. |
| AD-6 Payments and receipts | Record a payment (card or PayNow, amount, reference) against a package; the receipt is emailed to the player automatically. No refunds once purchased, except where the academy cancels a whole class run. |
| AD-7 Players | Search players; view profile, packages, bookings and history. Close, block or archive a player: future bookings are cancelled and credits frozen; credits are reinstated if the player is unblocked. |
| AD-8 Reports, exportable to Excel (Phase 2) | Per class: sessions held, bookings, attendance, no-shows and revenue. Per player: packages, payments, bookings, attendance and level history. Revenue per class: package price ÷ credits gives a value per credit, counted against the class when the session is attended or the credit is forfeited (late cancel or no-show). Credits lost to expiry are reported separately. |
| AD-9 Data requests | Handle PDPA access, correction, withdrawal and deletion requests. |

---

## 7. Business rules

A booking is confirmed only if it passes the six checks BR-1 to BR-6, in order; the first failure stops the booking and tells the player why. BR-7 then picks which package pays.

```mermaid
flowchart TD
    A[Player taps Book on a session] --> B{BR-1: Email verified and consents accepted?}
    B -- no --> B1[Ask to verify email or accept consents]
    B -- yes --> C{BR-2: Valid package of the right credit type and date?}
    C -- no --> C1[Offer to buy or renew a package]
    C -- yes --> D{BR-3: Competency level meets class level?}
    D -- no --> D1[Show level needed; offer to appeal]
    D -- yes --> E{BR-4: Place left in the session?}
    E -- no --> E1[Show Full; offer waitlist in Phase 2]
    E -- yes --> F{BR-5: No clash with another booking?}
    F -- no --> F1[Show the clashing booking]
    F -- yes --> G{BR-6: Before the booking cut-off?}
    G -- no --> G1[Booking closed; pick a later session]
    G -- yes --> H[Confirmed: credit reserved, email sent]
```

### Booking

- **BR-1** Account must have a verified email and current consents accepted (including parental consent for a player aged 14 to 17).
- **BR-2** Player must hold a paid, unfrozen package of the credit type the category needs, with a credit left, that does not expire before the session date.
- **BR-3** Player's level must be the class's level or higher. An Advanced player may book Intermediate or Beginner classes; a Beginner may book Beginner only. Exception: a new player who proposed a higher level at signup may book one session at that level for assessment (BR-16).
- **BR-4** The session must have a place left. The capacity check and the booking happen in one database transaction, so two people cannot take the last place.
- **BR-5** The player must not already be booked into a session that overlaps in time.
- **BR-6** Booking closes 24 hours before the session starts.
- **BR-7** If several packages qualify, the one expiring soonest is used.

### Packages and expiry

- **BR-8** Every session costs one credit. Credits can be used for any level. Class credits book Trainings; Games credits book Friendlies and Leagues.
- **BR-9** Expiry date = the earlier of (a) purchase date + 4 months and (b) first class date + 3 months. Until the first class, expiry shows as purchase date + 4 months. The first class date is the date of the first session the player was booked into and did not cancel in time (attended or no-show). A trial expires 1 month after purchase.
- **BR-10** Unused credits are lost on expiry, unless the package was frozen or extended.
- **BR-11** Admin can freeze a package for injury on request, for up to 2 months per package, with a medical certificate. The expiry date moves out by the length of the freeze. Admin can also extend a package.
- **BR-12** Reserved. (Unlimited packages are not offered in this version.)
- **BR-13** A paid trial at a discounted price is available to new players only: one per person (matched by name and date of birth), 1 session, valid 1 month, for any level up to the player's proposed level. A trial gives one Class credit.
- **BR-14** Reminder emails go out 14 days and 3 days before expiry.

### Competency

- **BR-15** When a player's level is lowered, or a class's level is raised, the player's future bookings in classes now above their level are cancelled automatically, credits are returned (the player did not choose to cancel), and the player is emailed.
- **BR-16** New players start at Beginner. At signup they may propose a higher level. They may book one session at the proposed level (using their trial or a credit) for assessment. After that class the coach confirms or declines the proposed level.
- **BR-17** An approved appeal changes the level permanently. Players can have one open appeal at a time. Any coach or Admin can decide it.
- **BR-18** A coach can change a level at any time without the player's input, with a note that is sent to the player.
- **BR-19** Every level change is written to the change log.

### Cancellation, attendance and waitlist

- **BR-20** Cancel 24 hours or more before start: credit returned. Later cancellation or no-show: credit lost.
- **BR-21** Session cancelled by the academy (weather, venue, coach): every booked player gets their credit back and an email.
- **BR-22** Attendance can be edited until 48 hours after the session ends.
- **BR-23** (Phase 2) When a place frees up, the first person on the waitlist gets it automatically: the credit is taken and an email is sent. This runs up to 24 hours before start; after that the waitlist closes.

### Venues and data

- **BR-24** Two sessions cannot use the same venue at overlapping times.
- **BR-25** An account is closed 1 year after the latest of: last class attended, last activity, and the expiry of the last package. At closure personal data is deleted or anonymised; payment records are kept for 5 years.
- **BR-26** When a player is closed, blocked or archived, their future bookings are cancelled and their credits are frozen. If the player is unblocked, the credits are reinstated.

---

## 8. Signup, login and consent

Signup collects the minimum data, records separate unticked consents with a version and timestamp, and stores passwords only as a salted slow hash. A Singapore lawyer should review the final privacy policy, parental consent and risk acknowledgement wording before launch.

### Age rules

- Age is worked out from year of birth only: current year minus birth year.
- 18 and above: the player holds their own account.
- 14 to 17: a parent or guardian signs up, owns the account, gives consent and receives all notifications; the player's name is entered separately.
- Minimum age is 14; signup is refused below that.
- One parent account can hold several children. At 18 the player is invited to take over the profile with their own email, keeping their history.

### Signup steps

1. Account holder enters email and password.
2. Player details: name, date of birth, sex (optional), phone, emergency contact, photo, health conditions (optional free text), and a proposed level if above Beginner.
3. Accept, each with its own unticked checkbox: privacy policy (required); risk acknowledgement (required); health declaration (required, once at signup); parental consent for a player aged 14 to 17 (required); marketing messages (optional, never required).
4. Verify the email by a one-time link before the first booking.

### PDPA requirements

- State the purposes clearly: account management, bookings, attendance (including photos), competency tracking, payments, safety (emergency contact, health conditions), changing-room planning and reporting (sex field), and service messages.
- Name who data is shared with (payment provider, email and WhatsApp provider, hosting provider) and where data is hosted if outside Singapore.
- Publish the business contact details of the Data Protection Officer.
- Let users withdraw consent and ask for access or correction through the app or by emailing the DPO.
- Do not collect NRIC numbers.
- Health conditions, photos and medical certificates are shown only to coaches assigned to that player's booked sessions, and to Admin (certificates: Admin only).
- Keep a breach response plan: a notifiable breach (likely significant harm, or 500 or more people affected) must be reported to the PDPC within 3 calendar days of the academy assessing it as notifiable ([PDPC](https://www.pdpc.gov.sg/Report-Data-Breach/Before-You-Report-A-Data-Breach-3/Info), [Regulations](https://sso.agc.gov.sg/SL/PDPA2012-S64-2021)).

**Children's data.** PDPC guidance requires parent or guardian consent for a child under 13 and allows a child aged 13 to 17 to consent if they understand the notice ([PDPC children's guidelines, Mar 2024](https://www.pdpc.gov.sg/-/media/files/pdpc/pdf-files/advisory-guidelines/advisory-guidelines-on-the-pdpa-for-children's-personal-data-in-the-digital-environment_mar24.pdf)). Requiring parental consent for everyone aged 14 to 17, as decided, is stricter and therefore fine.

**Liability wording.** Singapore law does not let a contract term or notice exclude liability for death or personal injury caused by negligence ([Unfair Contract Terms Act, s 2(1)](https://sso.agc.gov.sg/Act/396)). The signup text is therefore a risk acknowledgement (football involves contact, falls and injury; follow coach instructions; keep health conditions up to date), not a blanket waiver.

**Photo attendance.** Matching faces in a group photo processes personal data in a more intrusive way than a tap list. It is Phase 2 only. When built, it needs its own purpose in the privacy notice, a manual alternative for anyone who objects, and coach confirmation of every match.

### Login and password

- Email is the login ID, stored in lower case, unique.
- Passwords hashed with a slow, salted algorithm (Argon2id or bcrypt); never stored or emailed in plain text.
- Minimum 12 characters; reset by a single-use email link valid for 30 minutes.
- Lock or slow down login after 5 failed attempts in 15 minutes.
- Two-factor authentication for coaches and Admin, since they can see health information.
- Stack: Supabase (database, auth, storage) with a hosted front end. Supabase Auth provides hashing, email verification and reset flows out of the box.

---

## 9. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | HTTPS everywhere; role checks on the server for every action; row-level security so players and parents read only their own data. |
| Privacy | Health notes, photos and medical certificates visible to authorised roles only (section 8); every view of health notes is logged. |
| Audit | Log competency changes, attendance edits, bookings made on someone's behalf, package freezes and extensions, payments recorded, and deletions. |
| Concurrency | Capacity check and booking in one transaction; same for waitlist promotion. |
| Performance | Pages load in under 2 seconds on 4G; class page and attendance work on a weak signal at the pitch. |
| Time | All times in Singapore time (SGT, UTC+8). |
| Notifications | MVP: email for booking, change, cancellation, session cancelled by the academy, appeal decision, level change, freeze decision, receipt and expiry reminders. Phase 2: waitlist promotion by email, and the same notifications through WhatsApp; the MVP keeps a placeholder for WhatsApp. |
| Retention | At closure (BR-25), delete or anonymise personal data. Keep payment records for at least 5 years, as IRAS requires for business records ([IRAS](https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/record-keeping-requirements)). |
| Accessibility | WCAG 2.1 AA: readable contrast, labelled fields, works with phone screen readers. |
| Devices | Mobile-first web app on current iOS Safari and Android Chrome. |
| Backups | Daily database backup; restore tested before launch. |

---

## 10. Scope and phasing

The MVP covers what players, coaches and Admin need to run the academy day to day. In-app payment, WhatsApp, waitlist, reports and photo attendance follow in Phase 2, with placeholders in the MVP.

| Feature | MVP | Phase 2 | Later |
|---|:-:|:-:|:-:|
| Signup, consents, parent accounts for 14–17, email login, verification, password reset | ✓ | | |
| Admin: classes, sessions, venues with clash check, coach accounts and assignment | ✓ | | |
| Eligibility checks, booking, amend, cancel; coach booking on behalf | ✓ | | |
| Packages (Class credit, Games credit, trial), expiry rule, freeze and extend | ✓ | | |
| Payment recorded by Admin outside the app, receipt emailed automatically | ✓ | | |
| Coach class page with photos, levels and health notes; manual attendance | ✓ | | |
| Competency appeals, manual changes, first-class assessment, change log | ✓ | | |
| Weather or venue session cancellation with credits returned | ✓ | | |
| Player close, block, archive; retention closure job | ✓ | | |
| Email notifications | ✓ | | |
| Online payment in-app (card, PayNow) | | ✓ | |
| WhatsApp notifications | | ✓ | |
| Waitlist with queue number and automatic promotion | | ✓ | |
| Reports exportable to Excel | | ✓ | |
| Photo-based attendance | | ✓ | |
| Unlimited packages | | | ✓ |
| Player progress notes and skills tracking | | | ✓ |

---

## 11. Decisions and assumptions

### 11.1 Assumptions to confirm

The draft answers conflicted or left a gap on these points. This PRD applies the choice below; change it before build if wrong.

| # | Point | Choice applied |
|---|---|---|
| A1 | O13 set a limit for unlimited packages, but O21 said there are none. | No unlimited packages in this version (non-goal; "Later"). BR-12 is reserved. |
| A2 | O14 said credits work in all categories, but BR-8 proposed two credit types (Class and Games). | Two credit types. Class credits for Trainings; Games credits for Friendlies and Leagues. Credits work at any level. |
| A3 | Reports are Phase 2 (O12), but the draft listed them as a goal. | Reports and revenue per class are Phase 2. In the MVP Admin sees player history (AD-7). |
| A4 | Credits lost to expiry were not assigned to a class (O21). | Reported separately, not allocated to a class. |
| A5 | O19 "any level up to the proposed level" for trials. | Trial gives one Class credit, usable for any level up to the proposed level. |

### 11.2 Resolved items from the draft

| ID | Decision | Section |
|---|---|---|
| O1 | Admin creates and edits sessions; the assigned coach can cancel a session for weather or venue reasons. | 2, 5, 6 |
| O2 | Coaches can book and cancel for players. Walk-ins allowed only with a valid package; a credit is used. | 2, 5 |
| O3 | Minimum age 14 (by birth year); signup refused below that. | 8 |
| O4 | MVP: player pays by PayNow QR or card link outside the app; Admin records it; receipt emails automatically. Phase 2: in-app gateway. | 4, 6, 10 |
| O5 | No refunds once purchased, except where the academy cancels a whole class run. Lawyer to review. | 4, 6, 8 |
| O6 | Photo attendance is Phase 2; manual tap list is the MVP and the fallback. Needs a privacy notice purpose and an opt-out. | 5, 8, 10 |
| O7 | Supabase (database, auth, storage) with a hosted front end. | 8 |
| O8 | Only Admin can create, edit and delete categories. | 2 |
| O9 | One parent account can hold several children. At 18 the player is invited to take over with their own email, keeping history. | 8 |
| O10 | Photo required before the first class, uploaded by the player or parent; Admin can replace it. | 4, 8 |
| O11 | Amend to any eligible session, at least 24 hours before both sessions. | 4 |
| O12 | Waitlist and reports are Phase 2. Waitlist promotion is automatic up to 24 hours before start, credit taken, email sent. | 6, 7, 10 |
| O13 | Superseded by O21: no unlimited packages in this version (A1). | 7 |
| O14 | Two credit types, Class and Games (A2). Credits work at any level. | 3, 7 |
| O15 | First class date is the date of the first session the player was booked into and did not cancel in time (attended or no-show). | 7 |
| O16 | Admin approves; up to 2 months per package; medical certificate required; players request it from their profile. | 4, 6, 7 |
| O17 | Credits returned when bookings are cancelled by a level change; player emailed. | 7 |
| O18 | A new player may book one class at their proposed level (or their trial) for assessment; the coach confirms or declines after it. | 5, 7 |
| O19 | Trial: one per person (name and date of birth), 1 session, valid 1 month, any level up to the proposed level. | 6, 7 |
| O20 | Account closes 1 year after the latest of the three dates. Personal data deleted or anonymised; payment records kept 5 years. | 7, 9 |
| O21 | Revenue per class: package price ÷ credits, per session attended or forfeited. | 6 |
| O22 | Closed, blocked or archived players: future bookings cancelled; credits frozen; reinstated if unblocked. | 6, 7 |
| O23 | Any coach, and Admin, can approve appeals and change levels. | 2, 5 |
| O24 | Sex field is optional; used for changing-room planning and reporting only. | 3, 8 |
| O25 | Categories are Trainings, Friendlies and Leagues. | 3 |
| O26 | Success measure targets are set after the first month of live data. | 1 |

---

## Appendix A. Decision log

Answers from the draft and where this PRD applies them.

| Q | Decision | Applied in |
|---|---|---|
| Q1 | Single academy; coaches added over time. | 1, AD-3 |
| Q2 | Admin/Owner creates coach accounts, package types and prices. | 2, AD-3, AD-5 |
| Q3 | Mostly adults (18+ by birth year). 14–17 need parental consent; parent owns the account; player name entered separately. | 1, 2, 8 |
| Q4 | Only Admin creates, edits and deletes classes. | 2, 5, AD-1 |
| Q5 | Levels: Beginner, Intermediate, Advanced. Players book their level or below. | 3, BR-3 |
| Q6 | No age groups; booking checks competency only. | 3 |
| Q7 | Credit packages, mostly credit. Credits work across levels; one credit per session. (Unlimited later, per O21.) | 3, BR-8 |
| Q8 | Ineligible sessions shown locked with the reason. | ST-1 |
| Q9 | Coaches can book or cancel on a player's behalf. | CO-4 |
| Q10 | Waitlist needed; players see their queue number (Phase 2). | ST-6, BR-23 |
| Q11 | Amend to any eligible session (see O11). | ST-3 |
| Q12 | Booking closes 24h before; free cancellation up to 24h; late cancel or no-show loses the credit. | BR-6, BR-20 |
| Q13 | Card or PayNow only; no cash. | ST-4, AD-6 |
| Q14 | Expiry: earlier of purchase + 4 months or first class + 3 months. Freeze or extension allowed for injury. | BR-9, BR-11 |
| Q15 | Appeals are text only. | ST-7 |
| Q16 | Attendance editable for 48 hours. | CO-3, BR-22 |
| Q17 | Bookings above the player's new level are cancelled. | BR-15 |
| Q18 | Player notified of manual changes, with a note from the coach. | CO-6, BR-18 |
| Q19 | Email in MVP; WhatsApp expected (Phase 2, placeholder in MVP). | 9, 10 |
| Q20 | Health declaration at signup only; players update conditions in their account; coaches see a class summary with photos, names, conditions and levels. | ST-8, CO-2 |
| Q21 | Account closed 1 year after last class, last activity or credit expiry. | BR-25 |
| Q22 | Start at Beginner; player may propose higher; coach assesses at first class. | BR-16, CO-5 |
| Q23 | Paid trial at a discounted rate for new players. | BR-13 |
| Q24 | Venues are a fixed list managed by Admin; no two classes on the same pitch at once. | AD-4, BR-24 |
| Q25 | Tool stack: Supabase (see O7). | 8 |

## Appendix B. Sources

- [Unfair Contract Terms Act 1977, section 2(1)](https://sso.agc.gov.sg/Act/396)
- [PDPC Advisory Guidelines on Children's Personal Data in the Digital Environment (March 2024)](https://www.pdpc.gov.sg/-/media/files/pdpc/pdf-files/advisory-guidelines/advisory-guidelines-on-the-pdpa-for-children's-personal-data-in-the-digital-environment_mar24.pdf)
- [PDPC: notifying a data breach](https://www.pdpc.gov.sg/Report-Data-Breach/Before-You-Report-A-Data-Breach-3/Info)
- [Personal Data Protection (Notification of Data Breaches) Regulations 2021](https://sso.agc.gov.sg/SL/PDPA2012-S64-2021)
- [IRAS: record keeping requirements](https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/record-keeping-requirements)
