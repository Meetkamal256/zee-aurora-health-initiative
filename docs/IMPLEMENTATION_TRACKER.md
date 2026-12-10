# ZAHI Implementation Tracker

**Project:** Zee Aurora Health Initiative (ZAHI)  
**Last updated:** 10 December 2026  
**Status:** Active development  
**Location:** `docs/IMPLEMENTATION_TRACKER.md`

## 1. Project Overview and Development Decisions

### Technology stack
- Next.js 16 App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Prisma 7
- Neon PostgreSQL
- Better Auth
- Cloudflare R2 for file storage

### Development decisions
- Keep implementations simple; avoid unnecessary abstractions and over-engineering.
- Do not use Zod.
- Use the existing Prisma schema and Neon database.
- Follow ZAHI branding: primary blue `#0F74BC`, orange `#F4801C`, Montserrat, black, grey and white.
- Use theme variables and design tokens rather than hardcoded brand colours.
- Use approved ZAHI documents for website and organisational wording.
- Follow the existing permission and audit-log architecture.
- Work incrementally: inspect existing code, implement one feature, test it, then proceed.
- Use Conventional Commits.

### Important business rules
- Appointment requests are not automatically confirmed. The process involves review, proposal and patient acceptance.
- Default appointment proposal response window: 48 hours. Administrators may choose another expiry.
- Confirmed appointments receive reminders 24 hours before the appointment.
- Use Africa/Lagos for scheduling and display; store timestamps in UTC.
- Cancel obsolete reminders when an appointment is cancelled or rescheduled. Never send reminders for cancelled appointments.
- Track appointment workload ownership separately from healthcare-professional assignment.
- Website appointment requests initially have no assigned administrator.
- Record administrator assignment and reassignment history.
- Outstanding appointments owned by deactivated administrators must be reassigned.
- Preserve historical appointment snapshots when service or professional settings change.
- Never silently cancel or modify existing appointments when operational settings change.
- Keep appointment acceptance separate from service activation and eligibility approval.

---

## 2. Current Project Status

| Module | Status |
|---|---|
| Dashboard | Overview UI implemented; live data integration not audited |
| Appointments | Initial UI implemented; operational workflows outstanding |
| Healthcare Professionals | Profile and credential workflows implemented; several operational features outstanding |
| Healthcare Services | Core category and service management implemented; configuration features partly outstanding |
| Enquiries | Not started |
| Health Resources | Not started |
| Training | Not started |
| CMS / Content Management | Not started |
| Media Library | Not started |
| Notifications / Background Jobs | Not started |
| Operational Reports | Not started |

Modules marked Not started should receive detailed implementation plans only when development reaches them.

---

## 3. Dashboard

### Implemented
- [x] Dashboard overview page and initial UI.

### Outstanding
- [ ] Replace placeholder/demo values with live database-backed data.
- [ ] Connect dashboard metrics to actual operational records.
- [ ] Implement actionable alerts and links for outstanding work.
- [ ] Verify role-based visibility.
- [ ] Test metrics against database records.
- [ ] Test loading, empty and error states.
- [ ] Test responsive layout and accessibility.

**Note:** The current extent of live data integration has not been audited.

---

## 4. Appointments

### Current status
The appointments page and its filters, list, table and status tabs exist. The page currently uses hardcoded demonstration data. The operational appointment workflow has not been implemented.

### 4.1 Appointment request creation
- [ ] Implement public website appointment requests.
- [ ] Implement appointment creation by authorised administrators.
- [ ] Support WEBSITE and ADMIN appointment sources.
- [ ] Capture patient name and required phone number.
- [ ] Capture optional email and patient message.
- [ ] Capture service and preferred date/time/period.
- [ ] Support booking on behalf of another person, including patient and representative details.
- [ ] Record privacy acknowledgement, timestamp and policy version.
- [ ] Keep marketing consent separate from required privacy acknowledgement.
- [ ] Generate unique, non-reusable human-readable appointment references.
- [ ] Implement server-side validation, Turnstile verification, rate limiting and duplicate-submission protection.

### 4.2 Appointment lifecycle and history
- [ ] Implement valid server-side status transitions.
- [ ] Support PENDING, UNDER_REVIEW, AWAITING_PATIENT_RESPONSE, CONFIRMED, CANCELLED, COMPLETED, NO_SHOW and VOIDED.
- [ ] Implement append-only appointment history.
- [ ] Record actor, previous/new values, reason and timestamp.
- [ ] Preserve the distinction between CANCELLED and VOIDED.
- [ ] Restrict voiding to authorised roles and require a reason.
- [ ] Never delete appointment records.

### 4.3 Administrator workload and assignment
- [ ] Track workload ownership separately from professional assignment.
- [ ] Start website requests unassigned.
- [ ] Implement authorised assignment and reassignment.
- [ ] Record assignment history.
- [ ] Identify outstanding appointments owned by deactivated administrators.
- [ ] Require reassignment of their outstanding appointments.
- [ ] Show unassigned requests, administrator workload and action-required appointments on the dashboard.

### 4.4 Professional selection and availability
- [ ] Select professionals based on service eligibility, credentials, appointment mode, location and availability.
- [ ] Prevent selection of ineligible professionals.
- [ ] Check regular availability, confirmed bookings, active proposal holds, leave, exceptions and closures.
- [ ] Support location- and appointment-mode-aware availability.
- [ ] Prevent overlapping appointments across locations.
- [ ] Implement database-level double-booking protection.
- [ ] Implement minimum notice and maximum booking-window rules.
- [ ] Support authorised overrides with reasons where permitted.

### 4.5 Appointment proposals and patient responses
- [ ] Implement appointment proposals and temporary slot holds.
- [ ] Set the default response window to 48 hours.
- [ ] Allow authorised administrators to override the expiry.
- [ ] Generate secure, single-use, expiring patient response tokens.
- [ ] Store hashed tokens.
- [ ] Invalidate tokens when proposals are replaced, withdrawn or appointments cancelled/voided.
- [ ] Implement patient acceptance and decline.
- [ ] Validate token, expiry, proposal state, appointment state, eligibility and slot availability before acceptance.
- [ ] Make acceptance atomic to prevent double booking.
- [ ] Return declined proposals to UNDER_REVIEW.

### 4.6 Rescheduling and cancellation
- [ ] Implement staff-managed patient rescheduling requests.
- [ ] Preserve the original confirmed slot until the replacement proposal is accepted.
- [ ] Hold replacement slots while proposals are active.
- [ ] Release replacement holds after proposal expiry or decline.
- [ ] Implement cancellation with actor, timestamp and reason.
- [ ] Invalidate outstanding proposals and tokens after cancellation.
- [ ] Ensure cancellation leaves no active reminders.
- [ ] Notify relevant patient contacts after applicable changes.

### 4.7 Scheduling and reminders
- [ ] Use Africa/Lagos for scheduling and display.
- [ ] Store timestamps in UTC.
- [ ] Snapshot service duration and buffer at confirmation.
- [ ] Support authorised appointment-specific duration/buffer overrides.
- [ ] Implement reminders 24 hours before confirmed appointments.
- [ ] Never send reminders for cancelled appointments.
- [ ] Cancel obsolete reminders and schedule replacements after rescheduling.
- [ ] Track delivery attempts, failures and retries.
- [ ] Handle appointments confirmed within 24 hours without scheduling stale reminders.
- [ ] Create manual follow-up tasks when required contact channels are unavailable.

### 4.8 Appointment testing
- [ ] Test public and admin appointment creation.
- [ ] Test status transitions and history.
- [ ] Test assignment and reassignment.
- [ ] Test professional eligibility and availability.
- [ ] Test proposal expiry and token security.
- [ ] Test patient acceptance and decline.
- [ ] Test rescheduling and preservation of the original confirmed slot.
- [ ] Test cancellation and reminder invalidation.
- [ ] Test concurrent booking and double-booking protection.
- [ ] Test timezone handling and reminder scheduling.
- [ ] Test notification failures, retries and idempotency.
- [ ] Test role permissions.

**Dependencies:** Healthcare Services, Healthcare Professionals, eligibility, locations and availability.

---

## 5. Healthcare Professionals

### 5.1 Professional profiles

**Implemented**
- [x] Create professional profiles.
- [x] Upload professional profile images to R2.
- [x] List professionals from the database.
- [x] Search by name, job title and specialty.
- [x] Filter by profile and operational status.
- [x] Paginate professional lists and change page size.
- [x] View professional details.
- [x] Approve or reject profiles; rejection requires a reason.
- [x] Activate and deactivate professionals; deactivation requires a reason.
- [x] Prevent activation unless the profile is approved.

**Outstanding**
- [ ] Edit existing professional profiles.
- [ ] Add server-side image signature validation to the professional image upload endpoint.
- [ ] Support image replacement through profile editing.
- [ ] Confirm appropriate profile-editing permissions and UI visibility.

### 5.2 Credentials and supporting documents

**Implemented**
- [x] Create and edit professional credentials.
- [x] Support degree, professional licence, specialist certification, training certificate and other credential types.
- [x] Capture issuing body, registration number, issue date and expiry date.
- [x] Support PENDING, VERIFIED, REJECTED, REVOKED and SUSPENDED states.
- [x] Record verification method, reference/notes, reviewer and outcome.
- [x] Require reasons for negative verification outcomes.
- [x] Prevent document uploaders from reviewing their own documents or verifying associated credentials.
- [x] Upload PDF, JPEG and PNG documents to private R2 storage.
- [x] Validate file type, signature and maximum size in the upload action.
- [x] Maintain document versions and predecessor relationships.
- [x] Preserve previously accepted documents while replacements are pending or rejected.
- [x] Accept or reject uploaded documents with review history.
- [x] Retrieve private documents through authenticated, permission-protected routes.
- [x] Support inline viewing and download.
- [x] Keep document acceptance separate from credential verification.
- [x] Reset verified credentials to PENDING when their details are edited.

**Outstanding testing and refinements**
- [ ] Test complete credential lifecycle: create, upload, review, verify, edit and re-verify.
- [ ] Test replacement uploads, rejection, acceptance, version history and preservation of accepted versions.
- [ ] Test independent-review restrictions.
- [ ] Test private document retrieval for authorised and unauthorised roles.
- [ ] Verify retrieved object size against database metadata.
- [ ] Test R2 cleanup when professional creation fails after image upload.
- [ ] Test upload and database failure handling for credential documents.
- [ ] Review audit-log coverage for professional and credential changes.
- [ ] Review accessible error announcements in credential review forms.

### 5.3 Professional eligibility
- [ ] Implement professional eligibility calculation.
- [ ] Evaluate profile approval and operational status.
- [ ] Evaluate required credential types, names and issuing bodies.
- [ ] Evaluate verification state and credential expiry.
- [ ] Evaluate service assignment, supported appointment mode and location requirements.
- [ ] Recalculate eligibility when professional status or credential state changes.
- [ ] Recalculate eligibility when service credential requirements change.
- [ ] Prevent ineligible professionals from new appointment assignments.
- [ ] Flag affected existing appointments for review when eligibility changes; do not automatically cancel them.
- [ ] If an exceptional override is approved, restrict it to Super Admin, require reason, expiry and audit, and never bypass legal/regulatory requirements.

### 5.4 Professional-service assignments
- [ ] Manage professional-to-service assignments.
- [ ] Configure supported appointment modes per assignment.
- [ ] Support location restrictions where applicable.
- [ ] Prevent duplicate assignments.
- [ ] Deactivate/remove assignments without deleting historical records.
- [ ] Re-evaluate eligibility when assignments or service requirements change.
- [ ] Audit assignment changes.

### 5.5 Professional locations
- [ ] Assign professionals to healthcare locations.
- [ ] Activate/deactivate professional-location assignments.
- [ ] Use location assignments for availability and appointment eligibility.
- [ ] Preserve relevant history and audit changes.

### 5.6 Professional availability and exceptions
- [ ] Create multiple availability periods per day.
- [ ] Associate availability with appointment mode and, where relevant, location.
- [ ] Set effective-from and effective-until dates.
- [ ] Edit and deactivate availability periods.
- [ ] Create exceptions for annual leave, sick leave, training, personal time and other approved reasons.
- [ ] Support professional-specific and organisation/location-wide exceptions as designed.
- [ ] Check confirmed bookings and active holds before saving availability changes.
- [ ] Flag conflicts for review rather than silently changing existing appointments.
- [ ] Add role-appropriate permissions and server-side checks.

### 5.7 Professional module testing
- [ ] Test profile creation and editing.
- [ ] Test profile approval/rejection and required rejection reason.
- [ ] Test activation/deactivation and required deactivation reason.
- [ ] Test allowed and denied actions across relevant roles.
- [ ] Test credential creation/editing and verified-credential reset.
- [ ] Test verification outcomes and independent-review restrictions.
- [ ] Test document validation, versioning, review and private retrieval.
- [ ] Test eligibility calculations and recalculation triggers.
- [ ] Test service/location assignment and availability conflict rules.
- [ ] Test responsive behaviour and accessibility.

**Audit status:** The Healthcare Professionals folder has been reviewed. Profile creation, listing, detail viewing, profile review, operational status management and credential/document workflows exist. Profile editing, eligibility, assignments, locations and availability remain outstanding.

---

## 6. Healthcare Services

### 6.1 Service categories

**Implemented**
- [x] Create and list healthcare service categories.
- [x] Search, filter and paginate category lists.
- [x] Edit category name, description and display order.
- [x] Activate and deactivate categories.
- [x] Exclude inactive categories from new service creation.
- [x] Prevent deactivation when active services exist.
- [x] Preserve services when categories are deactivated.
- [x] Audit category creation, updates and status changes.
- [x] Enforce permissions in category data functions and server actions.
- [x] Correct helper text in `create-service-category-form.tsx`.

**Outstanding testing**
- [ ] Test category creation, editing and status changes across permitted roles.
- [x] Test active-service restriction on category deactivation.
- [ ] Test inactive-category behaviour in service creation and public-facing queries.
- [ ] Verify permission-based visibility of category actions.
- [ ] Test modal keyboard accessibility, Escape, focus handling and focus restoration.

### 6.2 Individual healthcare services

**Implemented**
- [x] Create services under active categories.
- [x] Capture service name, descriptions and slug.
- [x] Capture default duration and buffer.
- [x] Capture supported appointment modes.
- [x] Capture pricing type and NGN currency.
- [x] Capture optional pre-appointment instructions and display order.
- [x] Create services inactive, not accepting appointments and with PENDING_REVIEW eligibility by default.
- [x] Handle duplicate slug conflicts.
- [x] List services from the database.
- [x] Search and filter by status and eligibility.
- [x] Paginate service lists.
- [x] Display category, duration, pricing, eligibility and operational status.
- [x] Approve or reject service eligibility; rejection requires a reason.
- [x] Record reviewer, review time and rejection reason.
- [x] Keep eligibility approval separate from activation and appointment acceptance.
- [x] Preserve activation/acceptance settings during eligibility review.
- [x] Enforce server-side permissions for creation, listing and eligibility review.
- [x] Edit existing healthcare services.
- [x] Activate and deactivate individual services.
- [x] Enable and disable appointment acceptance.
- [x] Update pricing type and amount after creation through the existing edit form/action.
- [x] Update supported appointment modes after creation through the existing edit form/action.

### 6.3 Service pricing and appointment modes

**Existing implementation**
- Creation form: `create-healthcare-service-form.tsx`.
- Editing form: `edit-healthcare-service-form.tsx`.
- Update action: `update-healthcare-service.ts`.
- Pricing types: FIXED_PRICE, STARTING_PRICE, PRICE_ON_REQUEST and NO_PRICE_DISPLAY.
- Fixed Price and Starting Price require an amount.
- Price on Request and Do Not Display Pricing save without an amount.
- Currency is currently NGN.
- Supported appointment modes: IN_PERSON, HOME_VISIT and VIRTUAL.
- Server action validates pricing types and appointment modes, updates the service and appointment-mode records transactionally, and records previous/new values in the audit log.
- Fixed/starting prices must be positive and support up to two decimal places.
- The zero-price validation was corrected to reject amounts less than or equal to zero.
- `npx tsc --noEmit` and `npm run lint` passed after the correction.

**Remaining tests**
- [x] Test changing between all four pricing types.
- [x] Test valid fixed and starting prices.
- [x] Test rejection of zero, negative and invalid price values.
- [x] Test that switching to Price on Request or Do Not Display Pricing clears the amount.
- [x] Test adding and removing appointment modes.
- [x] Test invalid and duplicate appointment-mode submissions at the server.
- [x] Verify audit history records previous and new pricing/mode values.
- [] Verify existing appointment snapshots are not modified by service updates once appointment workflows exist.

### 6.4 Service activation and appointment acceptance safeguards

**Implemented**
- [x] Activation requires approved service eligibility and an active category.
- [x] Appointment acceptance can only be enabled for an active, approved service under an active category.
- [x] Appointment acceptance can be disabled independently of service/category status.
- [x] Activation/reactivation does not automatically enable appointment acceptance.
- [x] Deactivating a service automatically disables appointment acceptance.
- [x] Service activation/deactivation uses the existing `services.deactivate` permission.
- [x] Appointment acceptance uses the dedicated `services.manageAppointmentAcceptance` permission.
- [x] Super Admin and Admin can manage activation/deactivation and appointment acceptance.
- [x] Appointment Manager and Content Manager cannot manage these actions.
- [x] Server-side permission checks protect the actions.
- [x] Activation/deactivation and appointment acceptance changes are audited.
- [x] Duplicate appointment acceptance updates do not create unnecessary updates or duplicate audit entries.
- [x] Service records and relationships are preserved during deactivation.

### 6.5 Remaining service workflows
- [ ] Manage professional-to-service assignments.
- [ ] Configure professional appointment modes for each service assignment.
- [ ] Manage credential requirement groups using ALL_OF and ANY_OF matching.
- [ ] Manage individual credential requirements within those groups.
- [ ] Connect credential requirement changes to professional eligibility recalculation.
- [ ] Manage healthcare service images, including upload, replacement and cleanup.
- [ ] Decide and implement the service image storage approach.
- [ ] Prevent in-person booking until a verified healthcare location is configured.
- [ ] Flag affected existing appointments when operational service settings change; do not silently alter or cancel them.
- [ ] Preserve historical appointment service snapshots.

### 6.6 Service testing
- [ ] Test service creation validation and duplicate slug handling.
- [ ] Test eligibility approval/rejection and rejection reasons.
- [ ] Test that approval does not activate a service or enable appointment acceptance.
- [x] Test service editing and general validation.
- [x] Test activation/deactivation safeguards.
- [x] Test appointment acceptance prerequisites.
- [x] Test independent disabling of appointment acceptance.
- [x] Test automatic disabling of appointment acceptance on service deactivation.
- [x] Test that reactivation does not enable appointment acceptance.
- [x] Test role permissions and server-side denial of unauthorised updates.
- [x] Test appointment acceptance audit logging.
- [x] Test duplicate appointment acceptance updates.
- [x] Test category/service activation interactions.
- [ ] Complete targeted pricing and appointment-mode tests listed above.
- [ ] Test professional assignments and appointment-mode configuration.
- [ ] Test credential requirement management and eligibility recalculation.
- [ ] Test image upload/replacement and storage handling.
- [ ] Test historical snapshot behaviour after appointment workflows exist.
- [ ] Test responsive behaviour and accessibility.

### 6.7 Important service workflow distinction

Appointment acceptance controls whether a service is open to appointment requests. It does not mean the public appointment request, review, proposal, patient response or confirmation workflow has been implemented. Those remain part of the Appointments module.

### 6.8 Admin navigation access

- [x] Healthcare Services navigation item is visible only to Super Admin and Admin.
- [x] Content Manager does not see the item in the sidebar.
- [x] Direct access to `/admin/services` by Content Manager returns 404.
- [x] Page-level permission protection remains in place; sidebar visibility is not the security boundary.

**File:** `app/admin/(portal)/components/admin-sidebar.tsx`

### 6.9 Service development data

Four provisional records were created for development/testing:
1. Physician Consultation — Diabetes Care.
2. Home-care Nursing — Geriatric Care.
3. Personalised Dietary Plan — Diabetes Care.
4. Physiotherapy — Geriatric Care.

These are test settings, not approved operational commitments. ZAHI must approve the final service catalogue, prices and operational settings before production.

---

## 7. Modules Not Started

Do not begin these until the current priority modules and dependencies are sufficiently complete.

- [ ] Enquiries
- [ ] Health Resources
- [ ] Training
- [ ] CMS / Content Management
- [ ] Media Library
- [ ] Navigation and footer management
- [ ] Public website operational forms/integrations
- [ ] Notifications and background jobs
- [ ] Operational reports beyond the dashboard overview

---

## 8. Project-wide Testing and Production Readiness

### Development and database
- [ ] Run `npx tsc --noEmit` after relevant changes.
- [x] `npm run lint` passed with 0 errors and 0 warnings; rechecked 10 December 2026 after the pricing validation correction.
- [ ] Complete a production build.
- [ ] Review and test migrations against a fresh development database.
- [ ] Verify Prisma schema and generated client remain in sync.
- [ ] Test database constraints and transaction behaviour.

### Security and permissions
- [ ] Test authentication and allowed/denied role actions.
- [ ] Test public endpoints for validation, Turnstile, rate limits, idempotency and duplicate submissions before launch.
- [ ] Test private file access for authorised and unauthorised users.
- [ ] Review audit-log coverage for sensitive administrative actions.
- [ ] Review administrative account security and MFA.

### Operational reliability
- [ ] Test concurrency for double booking and capacity/locking rules.
- [ ] Test notification success, failure, retries and idempotency.
- [ ] Test background-job recovery.
- [ ] Test backup restoration.
- [ ] Configure monitoring and error reporting.

### User experience and release readiness
- [ ] Complete responsive checks.
- [ ] Complete WCAG 2.2 AA accessibility checks.
- [ ] Complete end-to-end acceptance testing.
- [ ] Ensure fictional data and test credentials are not present in production.

### Production approval dependencies
- [ ] ZAHI approves the bookable service catalogue and descriptions.
- [ ] ZAHI approves service prices and pricing display.
- [ ] ZAHI verifies operational locations and appointment modes.
- [ ] ZAHI verifies professional credentials and operational eligibility.
- [ ] ZAHI approves clinical/pre-appointment instructions.
- [ ] ZAHI approves legal/privacy wording and data-retention schedule.
- [ ] Configure production email, object storage, background jobs and monitoring.
- [ ] Enforce MFA and administrative account security.
- [ ] Test backup restoration and recovery.
- [ ] Complete security, accessibility and end-to-end acceptance testing.

---

## 9. Current Implementation Order

### Immediate next step: Finish testing Service Pricing and Appointment Modes
1. Test all pricing types and positive-price validation.
2. Test appointment-mode additions and removals.
3. Verify audit history for pricing and mode changes.
4. Confirm historical appointment snapshots are not affected by service updates when appointment workflows are implemented.
5. Run final checks.

### Next: Healthcare Services — Professional-Service Assignments
1. Inspect the existing Prisma models and current professional/service workflows.
2. Implement assignment management.
3. Configure supported appointment modes for each assignment.
4. Add permission checks and audit logging.
5. Connect assignments to professional eligibility.
6. Test assignment creation, updates, deactivation and duplicate prevention.

### Then: Healthcare Services — Credential Requirements
1. Implement ALL_OF and ANY_OF requirement groups.
2. Implement individual credential requirements.
3. Connect changes to professional eligibility recalculation.
4. Test requirement changes and eligibility outcomes.

### Then: Healthcare Services — Image Management
1. Decide storage and replacement behaviour.
2. Implement upload, replacement and cleanup.
3. Test file validation, storage and failure handling.

### After Healthcare Services
1. Healthcare Professionals — profile editing.
2. Professional eligibility calculation and recalculation.
3. Professional locations.
4. Professional availability and exceptions.
5. Appointments — database-backed list and operational workflows.
6. Other modules when their dependencies are ready.

---

## 10. Important Current Handover Notes

- Healthcare Services folder audit is complete. Do not repeat the full inventory audit.
- Healthcare Professionals folder audit is complete. Profile and credential workflows have been reviewed; remaining features are listed above.
- Service creation, editing, activation/deactivation and appointment acceptance are implemented.
- Service pricing and appointment-mode updates already exist in the service edit form and server action. Do not build duplicate management features.
- The positive-price validation correction is implemented; TypeScript and lint checks passed. Targeted functional tests remain.
- Appointment acceptance is not the public appointment booking workflow.
- Appointments currently use hardcoded demonstration data.
- Dashboard live-data coverage has not been audited.
- Prisma schema models for assignments, appointment modes and credential requirements already exist. Their existence does not mean their management workflows are implemented.
- Do not make schema changes or migrations without first establishing that the existing schema cannot support the required feature.
- Always inspect the current implementation before changing existing functionality.
- Update this tracker after meaningful milestones, keeping completed work, pending work and the immediate next step accurate.