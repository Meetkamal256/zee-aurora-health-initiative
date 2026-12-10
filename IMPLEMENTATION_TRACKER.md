# ZAHI Implementation Tracker

**Project:** Zee Aurora Health Initiative (ZAHI)  
**Last updated:** 10 December 2026  
**Purpose:** A shared, repository-level record of what has been started, what is implemented, what has been tested and what remains to be done.

**Working agreement:** This tracker is our shared source of truth. Before starting a new module or feature, update its scope and implementation checklist. After each meaningful feature, update the tracker based on what has actually been implemented and verified. Keep this file in `docs/` and use the latest version when resuming development.

---

## How to use this tracker

Use standard Markdown checkboxes:

- [ ] = not completed.
- [x] = completed and verified in the code/workflow.
- A feature that exists in code but has not been tested remains unchecked in the testing section, not necessarily the implementation section.
- Do not tick a whole module just because its page or database models exist.
- Do not assume a database model means the corresponding user interface or workflow has been implemented.
- Do not silently mark uncertain work as complete. If something has not been inspected, label it Not audited.
- Record important file paths, migrations, test results and commit references in the evidence/notes section.

### Our development routine

1. Before a feature: Review the requirements and existing code, then update this tracker with the agreed scope and implementation sequence.
2. One feature at a time: Inspect existing code, agree on the next step, implement it, and test it.
3. After each feature: Update the relevant checklist. Only mark implementation complete when the feature exists in code. Only mark testing complete when the relevant tests have passed.
4. At milestones: Run relevant checks, including `npx tsc --noEmit`, and a production build where appropriate. Commit using a Conventional Commit message and record it here.
5. When resuming later: Upload the latest `docs/IMPLEMENTATION_TRACKER.md`. Use it together with the current repository files as the project handover/context.

### Important development preferences

- Keep implementations simple. Avoid unnecessary abstractions and over-engineering.
- Do not use Zod.
- Use Prisma with the existing Neon PostgreSQL database.
- Follow the existing ZAHI branding and design system.
- Use existing theme variables and design tokens rather than hardcoding brand colours.
- Use wording and information from the approved ZAHI documents.
- Work incrementally, one feature at a time.
- Explain unfamiliar implementation decisions before proceeding.
- Use Conventional Commits.

---

# 1. Current project status

Only the following areas have been started:

| Area | Current position |
|---|---|
| Dashboard overview | Overview UI has been built; live data and operational integration still need verification. |
| Appointments | UI components exist and currently use hardcoded demonstration data. Operational appointment workflows have not been implemented. |
| Healthcare Professionals | Profile and credential workflows have been implemented. Profile editing, eligibility, assignments, locations and availability remain outstanding. |
| Healthcare Services | Category management, service creation, listing, eligibility review, individual service editing, activation/deactivation and appointment acceptance management have been implemented and tested. Pricing updates, appointment-mode updates, professional assignments, credential requirements and image management remain outstanding. |
| All other modules | Not started. Their routes/pages currently return 404. |

**Important:** A 404 page for a module means we have not started that module. Do not create detailed implementation checklists for it until we are ready to plan that module.

---

# 2. Dashboard overview

### Current position

The dashboard overview UI has been built. The exact live data and action coverage still need to be audited.

### Implementation

- [x] Dashboard overview page/UI created.
- [ ] Replace demonstration/placeholder values with live database-backed data.
- [ ] Connect dashboard metrics to actual operational records.
- [ ] Implement actionable alerts and links for outstanding work.
- [ ] Verify role-based visibility of dashboard data.

### Testing

- [ ] Test dashboard metrics against actual database records.
- [ ] Test role-based visibility.
- [ ] Test loading, empty and error states.
- [ ] Test responsive layout and accessibility.

**Notes / evidence:** Dashboard overview was built during the initial admin portal work. The exact data integration status has not yet been audited.

---

# 3. Appointments

### Current position

The appointments page and UI components exist, but the list is populated with hardcoded demonstration data. The operational appointment workflow is not yet built.

## 3.1 Existing UI

- [x] Appointments page and initial UI components created.
- [x] Appointment filters, list, table and status-tab UI created.
- [ ] Replace hardcoded demonstration data with database-backed queries.
- [ ] Build and connect functional appointment detail/actions.

## 3.2 Appointment request creation

- [ ] Implement public website appointment request creation.
- [ ] Implement appointment creation by authorised administrators.
- [ ] Support both WEBSITE and ADMIN appointment sources.
- [ ] Capture patient full name and required phone number.
- [ ] Capture optional email.
- [ ] Capture selected service and preferred date/time/period.
- [ ] Capture optional patient message.
- [ ] Support booking on behalf of another person, including patient and representative details.
- [ ] Record privacy acknowledgement, timestamp and policy version.
- [ ] Do not collect marketing consent as part of the required privacy acknowledgement.
- [ ] Generate unique, non-reusable human-readable appointment references.
- [ ] Add server-side validation, Turnstile verification, rate limiting and duplicate-submission protection.

## 3.3 Appointment lifecycle and history

- [ ] Implement appointment statuses and valid server-side transitions.
- [ ] Support PENDING, UNDER_REVIEW, AWAITING_PATIENT_RESPONSE, CONFIRMED, CANCELLED, COMPLETED, NO_SHOW and VOIDED.
- [ ] Implement append-only appointment history.
- [ ] Record actor type, actor ID where applicable, previous/new values, reason and timestamp.
- [ ] Preserve the distinction between CANCELLED and VOIDED.
- [ ] Restrict voiding to authorised roles and require a reason.
- [ ] Never delete appointment records.

## 3.4 Workload ownership and assignment

- [ ] Track appointment workload ownership separately from healthcare-professional assignment.
- [ ] Start website requests unassigned to an administrator.
- [ ] Implement authorised administrator assignment and reassignment.
- [ ] Record assignment/reassignment history.
- [ ] Track appointments owned by deactivated administrators.
- [ ] Require outstanding appointments belonging to deactivated administrators to be reassigned.
- [ ] Implement appropriate dashboard indicators for unassigned requests and administrator workload.

## 3.5 Professional selection and availability

- [ ] Implement professional selection using service eligibility, credentials, appointment mode, location and availability.
- [ ] Prevent ineligible professionals from being selected.
- [ ] Implement availability checks using regular periods, confirmed bookings, active proposal holds, leave, exceptions and closures.
- [ ] Support location- and appointment-mode-aware availability.
- [ ] Prevent overlapping appointments across locations.
- [ ] Implement database-level double-booking protection.
- [ ] Implement minimum notice and maximum booking-window rules.
- [ ] Support authorised overrides with a reason where permitted.

## 3.6 Appointment proposals and patient responses

- [ ] Implement appointment proposals.
- [ ] Implement temporary slot holds for active proposals.
- [ ] Set the default patient response window to 48 hours.
- [ ] Allow authorised administrators to select a different expiry.
- [ ] Generate secure, single-use, expiring patient response tokens.
- [ ] Store hashed response tokens.
- [ ] Invalidate tokens when a proposal is replaced, withdrawn or the appointment is cancelled/voided.
- [ ] Implement patient acceptance and decline.
- [ ] Validate token, expiry, proposal state, appointment state, eligibility and slot availability before acceptance.
- [ ] Make acceptance atomic to prevent double booking.
- [ ] Return declined proposals to UNDER_REVIEW.

## 3.7 Rescheduling and cancellation

- [ ] Implement staff-managed patient rescheduling requests.
- [ ] Preserve the original confirmed slot until a replacement proposal is accepted.
- [ ] Hold the replacement slot while the proposal is active.
- [ ] Release the replacement hold if the proposal expires or is declined.
- [ ] Implement appointment cancellation with actor, timestamp and reason.
- [ ] Invalidate outstanding proposals and response tokens after cancellation.
- [ ] Ensure cancellation does not leave active reminders.
- [ ] Notify the relevant patient contact after applicable changes.

## 3.8 Scheduling and reminders

- [ ] Use Africa/Lagos for appointment scheduling and display.
- [ ] Store timestamps in UTC.
- [ ] Implement service duration and buffer snapshots at confirmation.
- [ ] Support appointment-specific duration/buffer overrides where authorised.
- [ ] Implement 24-hour reminders for confirmed appointments.
- [ ] Do not send reminders for cancelled appointments.
- [ ] Cancel obsolete reminders and schedule new ones after rescheduling.
- [ ] Track notification delivery attempts, failures and retries.
- [ ] Handle appointments confirmed within 24 hours without scheduling a stale reminder.
- [ ] Create manual follow-up tasks when required contact channels are unavailable.

## 3.9 Testing

- [ ] Test public and admin appointment creation.
- [ ] Test status transitions and appointment history.
- [ ] Test administrator assignment and reassignment.
- [ ] Test professional eligibility and availability checks.
- [ ] Test proposal expiry and response-token security.
- [ ] Test patient acceptance and decline.
- [ ] Test rescheduling while preserving the original confirmed slot.
- [ ] Test cancellation and reminder invalidation.
- [ ] Test concurrent booking attempts and database-level double-booking protection.
- [ ] Test timezone handling and reminder scheduling.
- [ ] Test notification failures, retries and idempotency.
- [ ] Test role permissions.

**Dependencies:** Healthcare Services, Healthcare Professionals, professional eligibility, locations and availability.

---

# 4. Healthcare Professionals

## 4.1 Professional profiles

### Implemented in code reviewed

- [x] Create a healthcare professional profile.
- [x] Upload a professional profile image to R2.
- [x] List professionals from the database.
- [x] Search by name, job title and specialty.
- [x] Filter by profile status.
- [x] Filter by operational status.
- [x] Paginate the professionals list and change page size.
- [x] View a professional detail page.
- [x] Review a profile: approve or reject, requiring a reason for rejection.
- [x] Activate and deactivate a professional, requiring a reason for deactivation.
- [x] Prevent activation unless the profile is approved.

### Not yet implemented

- [ ] Edit an existing professional profile.
- [ ] Add server-side image signature validation to the professional image upload endpoint.
- [ ] Support image replacement through the profile-editing workflow.
- [ ] Add/confirm appropriate edit permission and UI visibility when profile editing is implemented.

## 4.2 Credentials and supporting documents

### Implemented in code reviewed

- [x] Create professional credentials.
- [x] Edit professional credentials.
- [x] Support credential types: degree, professional licence, specialist certification, training certificate and other.
- [x] Capture issuing body, registration number and issue/expiry dates.
- [x] Support PENDING, VERIFIED, REJECTED, REVOKED and SUSPENDED credential states.
- [x] Record verification method, reference/notes, reviewer and outcome.
- [x] Require a reason for negative verification outcomes.
- [x] Prevent a document uploader from reviewing their own document or verifying the associated credential.
- [x] Upload PDF, JPEG and PNG credential documents to private R2 storage.
- [x] Validate document type, file signature and maximum file size in the upload action.
- [x] Maintain document versions and predecessor relationships.
- [x] Preserve the previously accepted document while a replacement is pending or rejected.
- [x] Accept or reject uploaded documents with review history.
- [x] Retrieve private documents through an authenticated, permission-protected route.
- [x] Support inline viewing and download.
- [x] Keep document acceptance separate from credential verification.
- [x] Reset a previously verified credential to PENDING when its details are edited.

### Testing / refinements still required

- [ ] Test the complete credential lifecycle: create, upload, review, verify, edit and re-verify.
- [ ] Test replacement upload, rejection, acceptance, version history and preservation of the previously accepted version.
- [ ] Test independent-review restrictions.
- [ ] Test private document retrieval for authorized and unauthorized roles.
- [ ] Verify retrieved object size against database metadata.
- [ ] Test R2 cleanup when professional creation fails after image upload.
- [ ] Test upload and database failure handling for credential documents.
- [ ] Review audit-log coverage for professional and credential creation and consequential state changes.
- [ ] Review accessible error announcements in credential review forms.

## 4.3 Professional eligibility — not yet implemented

- [ ] Implement professional eligibility calculation.
- [ ] Evaluate profile approval and operational status.
- [ ] Evaluate required credential types, names and issuing bodies.
- [ ] Evaluate credential verification state and expiry.
- [ ] Evaluate service assignment, supported appointment mode and location requirements.
- [ ] Recalculate eligibility when professional status or credential state changes.
- [ ] Recalculate eligibility when service credential requirements change.
- [ ] Prevent ineligible professionals from being selected for new appointment assignments.
- [ ] Flag affected existing appointments for review when eligibility changes; do not automatically cancel them.
- [ ] If an exceptional eligibility override is approved, restrict it to Super Admin, require reason, expiry and audit, and never bypass legal or regulatory requirements.

## 4.4 Professional service assignments — not yet implemented

- [ ] Manage professional-to-service assignments.
- [ ] Configure supported appointment modes for each assignment.
- [ ] Support location restrictions where applicable.
- [ ] Prevent duplicate professional-service assignments.
- [ ] Deactivate/remove assignments without deleting historical records.
- [ ] Re-evaluate eligibility when assignments or service requirements change.
- [ ] Audit assignment changes.

## 4.5 Professional locations — not yet implemented

- [ ] Assign professionals to healthcare locations.
- [ ] Activate/deactivate professional-location assignments.
- [ ] Use location assignments when evaluating availability and appointment eligibility.
- [ ] Preserve relevant history and audit changes.

## 4.6 Professional availability and exceptions — not yet implemented

- [ ] Create and manage multiple availability periods per day.
- [ ] Associate availability with appointment mode and, where relevant, location.
- [ ] Set effective-from and effective-until dates.
- [ ] Edit and deactivate availability periods.
- [ ] Create exceptions for annual leave, sick leave, training, personal time and other approved reasons.
- [ ] Support professional-specific and organisation/location-wide exceptions as designed.
- [ ] Check confirmed bookings and active holds before saving availability changes.
- [ ] Flag conflicts for review rather than silently changing existing appointments.
- [ ] Add role-appropriate availability permissions and server-side checks.

## 4.7 Professional module testing

- [ ] Test profile creation with valid and invalid data.
- [ ] Test profile editing after implementation.
- [ ] Test profile review approval/rejection and required rejection reason.
- [ ] Test activation/deactivation and required deactivation reason.
- [ ] Test allowed and denied actions for every relevant role.
- [ ] Test credential creation/editing and verified-credential reset to pending.
- [ ] Test all credential verification outcomes and independent-review restrictions.
- [ ] Test document upload validation, versioning, review and private retrieval.
- [ ] Test eligibility calculations and recalculation triggers after eligibility is implemented.
- [ ] Test service/location assignment and availability conflict rules after those features are implemented.
- [ ] Test responsive behaviour and accessibility.

**Audit note:** The Healthcare Professionals folder has been reviewed. Profile creation, listing, detail viewing, profile review, operational status management and credential/document workflows exist. Profile editing, eligibility calculation, service/location assignments and availability/exception management are outstanding. Do not repeat the completed code inventory audit.

---

# 5. Healthcare Services

## 5.1 Service categories

### Implemented in code reviewed

- [x] Create healthcare service categories.
- [x] View/list service categories.
- [x] Search and filter categories.
- [x] Paginate category lists.
- [x] Edit category name, description and display order.
- [x] Activate and deactivate categories.
- [x] Exclude inactive categories from new service creation.
- [x] Prevent category deactivation when active services exist.
- [x] Preserve services when a category is deactivated; do not cascade-delete them.
- [x] Record category creation and update/status changes in audit logs.
- [x] Enforce permissions in category data functions and server actions.

### Testing / refinements

- [ ] Test category creation, editing and status changes across permitted roles.
- [x] Test the active-service restriction on category deactivation.
- [ ] Test inactive category behaviour in service creation and public-facing queries.
- [ ] Verify permission-based visibility of category actions.
- [ ] Test modal keyboard accessibility, including Escape, focus handling and focus restoration.
- [x] Correct the misplaced/incomplete helper text in create-service-category-form.tsx.

## 5.2 Individual healthcare services

### Implemented in code reviewed

- [x] Create a healthcare service under an active category.
- [x] Capture service name, descriptions and slug.
- [x] Capture default duration and buffer.
- [x] Capture supported appointment modes.
- [x] Capture pricing type and NGN currency.
- [x] Capture optional pre-appointment instructions.
- [x] Capture display order.
- [x] Create new services inactive and not accepting appointments by default.
- [x] Create new services with eligibility status PENDING_REVIEW.
- [x] Handle duplicate slug conflicts.
- [x] List healthcare services from the database.
- [x] Search and filter services by status and eligibility.
- [x] Paginate the service list.
- [x] Display service category, duration, pricing, eligibility and operational status.
- [x] Review service eligibility by approving or rejecting.
- [x] Require a reason when rejecting a service.
- [x] Record reviewer, review time and rejection reason.
- [x] Support both approval and rejection decisions.
- [x] Keep eligibility approval separate from service activation and appointment acceptance.
- [x] Preserve active/appointment-acceptance settings when reviewing eligibility.
- [x] Enforce server-side permission checks for service creation, listing and eligibility review.
- [x] Edit an existing healthcare service.

### Confirmed outstanding service workflows

The complete Services folder audit initially identified the following missing individual-service workflows. Individual service editing, activation/deactivation and appointment acceptance have since been implemented and tested.

- [x] Edit an existing healthcare service.
- [x] Activate and deactivate an individual healthcare service.
- [x] Enable and disable appointment acceptance.
- [ ] Update service pricing after creation.
- [ ] Update supported appointment modes after creation.
- [ ] Manage professional-to-service assignments.
- [ ] Configure professional appointment modes for each service assignment.
- [ ] Manage service credential requirement groups using ALL_OF and ANY_OF matching.
- [ ] Manage individual credential requirements within those groups.
- [ ] Manage healthcare service images.
- [ ] Implement service detail/edit views and corresponding data queries where needed.

### Service configuration safeguards and integration

- [x] Enforce the services.deactivate permission for service activation and deactivation (Super Admin and Admin allowed; Appointment Manager and Content Manager denied).
- [x] Prevent service activation unless eligibility is approved and the service category is active.
- [x] Prevent appointment acceptance unless the service is active, its eligibility is approved and its category is active.
- [x] Allow administrators to disable appointment acceptance independently of service activation or category status.
- [x] Keep appointment acceptance separate from service activation; activating or reactivating a service does not automatically enable appointment acceptance.
- [x] Automatically disable appointment acceptance when a service is deactivated.
- [x] Enforce the dedicated services.manageAppointmentAcceptance permission for appointment acceptance management.
- [ ] Prevent in-person booking until a verified healthcare location is configured.
- [ ] Connect service credential requirement changes to professional eligibility recalculation.
- [ ] Preserve historical appointment service snapshots when service settings change.
- [ ] Flag affected existing appointments when operational service settings change; do not silently alter or cancel them.
- [x] Record service activation and deactivation in audit logs, including the action and reason where provided/required.
- [x] Record appointment acceptance enable/disable actions in audit logs, including actor, service ID and previous/new values.
- [ ] Decide and implement the service image storage approach.

**Important appointment workflow distinction:** The appointment acceptance setting controls whether a service is open to appointment requests. It does not mean that the full public appointment request, review, proposal, patient response or confirmation workflow has been implemented. Those workflows remain part of the Appointments module.

## 5.3 Service testing

- [ ] Test service creation validation and duplicate slug handling.
- [ ] Test service eligibility approval and rejection, including rejection reason.
- [ ] Test that approval does not activate a service or enable appointment acceptance.
- [x] Test service editing and validation.
- [x] Test service activation/deactivation safeguards, including eligibility and active-category requirements.
- [x] Test appointment acceptance prerequisites: service must be active, approved and under an active category.
- [x] Test that appointment acceptance can be disabled independently.
- [x] Test that service deactivation automatically disables appointment acceptance.
- [x] Test that service activation/reactivation does not automatically enable appointment acceptance.
- [x] Test appointment acceptance role permissions (Super Admin/Admin allowed; Appointment Manager/Content Manager denied).
- [x] Test server-side rejection of unauthorised appointment acceptance updates.
- [x] Test appointment acceptance audit logging for enable and disable actions.
- [x] Test duplicate appointment acceptance updates do not create unnecessary updates or duplicate audit entries.
- [x] Test category/service activation interactions.
- [x] Test role permissions for service activation/deactivation (Super Admin/Admin allowed; Appointment Manager/Content Manager denied).
- [ ] Test professional assignments and appointment-mode configuration.
- [ ] Test credential requirement management and eligibility recalculation after implementation.
- [ ] Test pricing changes and audit history.
- [ ] Test image upload/replacement and storage handling after implementation.
- [ ] Test historical snapshot behaviour after appointment workflows are implemented.
- [ ] Test responsive behaviour and accessibility.

### Healthcare Service Editing — completed test evidence

The individual Healthcare Service Editing workflow has been implemented, checked and pushed.

The following user-confirmed tests passed:

- [x] Edit page loads correctly.
- [x] Changes save and persist in the database.
- [x] Required-field validation works and prevents invalid submissions.
- [x] Existing database data remains unchanged after an invalid submission.
- [x] Correcting validation errors allows the update to complete successfully.
- [x] Successful update redirects to the expected page.
- [x] Reopening the service confirms the updated information persisted.
- [x] Final project checks passed.

**Commit status:** User confirmed that the changes were committed and pushed. Exact commit hash was not provided in this handover.

**Commit message used:**

`feat(admin): complete healthcare service edit workflow`

### Healthcare Service Activation/Deactivation — completed test evidence

The individual Healthcare Service Activation/Deactivation workflow has been implemented, checked and pushed.

The following user-confirmed tests passed:

- [x] Activate an approved service under an active category.
- [x] Prevent activation unless service eligibility is approved.
- [x] Prevent activation when the service category is inactive.
- [x] Require a reason for deactivation.
- [x] Allow activation/reactivation without requiring a reason.
- [x] Keep appointment acceptance disabled after activation/reactivation.
- [x] Verify Super Admin and Admin permissions.
- [x] Verify Appointment Manager and Content Manager are denied.
- [x] Verify unauthorised server-action requests are rejected.
- [x] Verify service records and existing relationships are preserved during deactivation.
- [x] Verify activation/deactivation audit history.

**Commit message used:**

`feat(admin): add healthcare service activation and deactivation`

**Commit status:** User confirmed that the changes were committed and pushed. Exact commit hash was not provided in this handover.

### Healthcare Service Appointment Acceptance Management — completed test evidence

The separate appointment acceptance management workflow has been implemented and user-tested.

**Implementation details:**

- Server action: `app/admin/(portal)/services/actions/update-healthcare-service-appointment-acceptance.ts`.
- Uses the dedicated `services.manageAppointmentAcceptance` permission.
- Super Admin and Admin can manage appointment acceptance.
- Appointment Manager and Content Manager cannot manage appointment acceptance.
- The action checks authentication and permission on the server.
- Enabling acceptance requires the service to be active, approved and under an active category.
- Disabling acceptance is allowed independently of service activation and category status.
- Enabling/disabling acceptance does not activate or deactivate the service.
- Service activation/reactivation does not automatically enable appointment acceptance.
- Deactivating a service automatically disables appointment acceptance.
- Enable/disable actions are recorded in audit logs with actor, service ID, previous values and new values.
- Repeating an update when the service is already in the requested state does not create an unnecessary update or duplicate audit entry.
- The confirmation text explains the patient-facing request-and-confirm process without referring to unfinished development work.
- The appointment acceptance setting does not mean the full public appointment request workflow is complete.

**User-confirmed tests passed:**

- [x] TypeScript check: `npx tsc --noEmit`.
- [x] ESLint check: `npm run lint`.
- [x] Enable appointment acceptance for an active, approved service under an active category.
- [x] Disable appointment acceptance successfully.
- [x] Prevent enabling acceptance when the service is inactive.
- [x] Prevent enabling acceptance when eligibility is not approved.
- [x] Prevent enabling acceptance when the service category is inactive.
- [x] Confirm disabling acceptance remains allowed independently of service activation/category status.
- [x] Verify Super Admin and Admin can manage appointment acceptance.
- [x] Verify Appointment Manager and Content Manager cannot manage appointment acceptance.
- [x] Verify server-side permission protection.
- [x] Verify audit logging for both enabling and disabling acceptance.
- [x] Verify service deactivation automatically disables appointment acceptance.
- [x] Verify service reactivation does not automatically enable appointment acceptance.
- [x] Verify repeated updates do not create duplicate audit entries.
- [x] Verify existing service review, editing, activation and deactivation workflows still work.

**Commit message to use:**

`feat(admin): manage healthcare service appointment acceptance`

**Commit status:** Awaiting user confirmation that changes have been committed and pushed. Exact commit hash not yet recorded.

## 5.4 Services audit evidence

**Audit status:** COMPLETE — code inventory reviewed.

The following files and areas were reviewed:

- `app/admin/(portal)/services/actions/`
- `app/admin/(portal)/services/components/`
- `app/admin/(portal)/services/data/`
- `app/admin/(portal)/services/new/page.tsx`
- `app/admin/(portal)/services/page.tsx`
- Relevant Prisma schema models and service permissions.

**Confirmed implemented by the initial audit:**

- Category creation, editing, listing and activation/deactivation.
- Service creation and listing.
- Service eligibility approval/rejection.

**Subsequently implemented and tested:**

- Individual healthcare service editing.
- Individual healthcare service activation/deactivation.
- Individual healthcare service appointment acceptance management.

**Still outstanding from the reviewed module:**

- Pricing updates.
- Appointment-mode updates.
- Professional-service assignment management.
- Credential requirement management.
- Service image management.

### Activation/deactivation implementation evidence

- Server action: `app/admin/(portal)/services/actions/update-healthcare-service-status.ts`.
- Reuses the existing `services.deactivate` permission for both activation and deactivation; permissions.ts was not changed for this feature.
- Only Super Admin and Admin can perform these actions. Appointment Manager and Content Manager cannot.
- Activation requires approved service eligibility and an active service category.
- Deactivation requires a reason; activation reason is optional.
- Activation/deactivation are recorded in audit logs (`HEALTHCARE_SERVICE_ACTIVATED` and `HEALTHCARE_SERVICE_DEACTIVATED`).
- Activation and deactivation both keep appointment acceptance disabled; enabling appointment acceptance is a separate workflow.
- Deactivation preserves the service and its existing relationships; it does not delete the service.
- User-confirmed functional tests passed for activation, deactivation, reactivation, optional/required reasons, eligibility/category safeguards, role restrictions and server-side denial of unauthorised requests.

### Appointment acceptance implementation evidence

- Server action: `app/admin/(portal)/services/actions/update-healthcare-service-appointment-acceptance.ts`.
- Added the dedicated `manageAppointmentAcceptance` permission to the services permission statement in `lib/auth/permissions.ts`.
- Super Admin and Admin are allowed to manage appointment acceptance; Appointment Manager and Content Manager are denied.
- The Healthcare Services page checks and passes `canManageAppointmentAcceptance` through the list and table components.
- The Healthcare Services table provides the enable/disable control and confirmation modal.
- Enabling requires an active service, approved eligibility and an active category.
- Disabling remains allowed even when the service or category is inactive.
- The action uses a database transaction and records `HEALTHCARE_SERVICE_APPOINTMENT_ACCEPTANCE_ENABLED` or `HEALTHCARE_SERVICE_APPOINTMENT_ACCEPTANCE_DISABLED` in audit logs.
- Repeated requests for the existing state return an already-enabled/already-disabled response without creating another audit entry.
- Service deactivation continues to set `acceptsAppointments` to false.
- Service activation/reactivation does not automatically enable appointment acceptance.
- User confirmed all functional tests and the TypeScript/lint checks passed.

### Admin navigation access correction

- File: `app/admin/(portal)/components/admin-sidebar.tsx`.
- Removed contentManager from the Healthcare Services navigation item's allowed roles. The item is now visible only to superadmin and admin.
- User confirmed that Content Manager no longer sees Healthcare Services in the sidebar and receives a 404 when attempting to access `/admin/services` directly.
- Page-level permission protection remains in place; sidebar visibility is not treated as the security boundary.

**Important schema note:** Prisma models such as ServiceAppointmentMode, ProfessionalService, ProfessionalServiceMode, ServiceCredentialRequirementGroup and ServiceCredentialRequirement exist. Their existence does not mean their management workflows have been implemented.

### Development test data note

Four provisional service records were created for development/testing:

1. Physician Consultation — Diabetes Care.
2. Home-care Nursing — Geriatric Care.
3. Personalised Dietary Plan — Diabetes Care.
4. Physiotherapy — Geriatric Care.

These are provisional test settings, not approved operational commitments. ZAHI must approve the final service catalogue, pricing and operational settings before production.

---

# 6. Modules not started

The following modules have not been started. Their pages/routes currently return 404. We will add detailed feature checklists only when we are ready to plan that module.

- [ ] Enquiries
- [ ] Health Resources
- [ ] Training
- [ ] CMS / content management
- [ ] Media library
- [ ] Navigation and footer management
- [ ] Public website operational forms/integrations
- [ ] Notifications and background jobs
- [ ] Operational reports beyond the dashboard overview

---

# 7. Project-wide testing and production readiness

These checks apply as the relevant features are implemented.

### Development and database checks

- [ ] Run `npx tsc --noEmit` and resolve errors.
- [x] Run `npm run lint` with 0 errors and 0 warnings (9 Dec 2026; rechecked 10 Dec 2026).
- [ ] Complete a production build.
- [ ] Review and test migrations against a fresh development database.
- [ ] Verify Prisma schema and generated client remain in sync.
- [ ] Test database constraints and transaction behaviour.

### Security and permissions

- [ ] Test authentication and allowed/denied role actions.
- [ ] Test public endpoints for validation, Turnstile, rate limits, idempotency and duplicate submissions before launch.
- [ ] Test private file access for authorized and unauthorized users.
- [ ] Review audit-log coverage for sensitive administrative actions.
- [ ] Review administrative account security and MFA.

### Operational reliability

- [ ] Test concurrency for double booking and other capacity/locking rules.
- [ ] Test notification success, failure, retries and idempotency.
- [ ] Test background-job recovery.
- [ ] Test backup restoration.
- [ ] Configure monitoring and error reporting.

### User experience and release readiness

- [ ] Complete responsive checks.
- [ ] Complete WCAG 2.2 AA accessibility checks.
- [ ] Complete end-to-end acceptance testing.
- [ ] Ensure no fictional data or test credentials are present in production.

### Production approval dependencies

- [ ] ZAHI approves the bookable service catalogue and descriptions.
- [ ] ZAHI approves service prices and pricing display.
- [ ] ZAHI verifies operational locations and appointment modes.
- [ ] ZAHI verifies professional credentials and operational eligibility.
- [ ] ZAHI approves clinical/pre-appointment instructions.
- [ ] ZAHI approves legal/privacy wording and the data-retention schedule.
- [ ] Production email, object storage, background jobs and monitoring are configured.
- [ ] MFA and administrative account security are enforced.
- [ ] Backup restoration and recovery are tested.
- [ ] Security, accessibility and end-to-end acceptance tests pass.

---

# 8. Work log and handover notes

Update this section at each meaningful milestone so we can resume without relying on chat history alone.

| Date | Module / feature | What changed / test result | Commit |
|---|---|---|---|
| 8 Dec 2026 | Healthcare Professionals | File-by-file audit completed. Profile creation, listing, review, operational status, credential lifecycle, document versioning/review and private retrieval are implemented. Profile editing, eligibility, service/location assignments and availability/exceptions remain outstanding. | — |
| 8 Dec 2026 | Healthcare Services | Complete Services folder audit finished. Category management, service creation/listing and eligibility review are implemented. Individual service editing, lifecycle/configuration, professional assignments, credential requirements and image management remain outstanding. | — |
| 8 Dec 2026 | Healthcare Services | Service eligibility approval/rejection functionality was implemented, tested and pushed by the user. | User-confirmed push; exact commit not recorded. |
| 8 Dec 2026 | Appointments | UI exists and uses hardcoded demonstration data; operational workflows remain outstanding. | — |
| 8 Dec 2026 | Dashboard | Overview UI has been built; live data integration needs verification. | — |
| 8 Dec 2026 | Implementation Tracker | Updated after the complete Healthcare Services audit and Healthcare Professionals review. | Add commit after saving this version. |
| 9 Dec 2026 | Healthcare Services — Editing | Implemented the individual healthcare service editing workflow. Edit page loading, successful updates, persistence, required-field validation, invalid-submission protection, redirect behaviour and final project checks were confirmed passing by the user. Changes committed and pushed. | `feat(admin): complete healthcare service edit workflow` — user-confirmed commit and push; exact hash not provided. |
| 9 Dec 2026 | Implementation Tracker | Updated to record Healthcare Service Editing as implemented and tested. Next priority changed to Individual Service Activation/Deactivation. | Commit after saving this tracker update. |
| 9 Dec 2026 | Healthcare Services — Activation/Deactivation | Implemented individual service activation/deactivation with server-side permission checks, eligibility and active-category safeguards, required deactivation reason, audit logging, and preservation of service relationships. User-confirmed tests passed for activation, deactivation, reactivation, safeguards, role restrictions and unauthorised server-action denial. Appointment acceptance remains disabled and is managed separately. | `feat(admin): add healthcare service activation and deactivation` — user-confirmed commit and push; exact hash not provided. |
| 9 Dec 2026 | Admin Sidebar — Role Visibility | Removed Content Manager from the Healthcare Services navigation item's allowed roles. User confirmed the item is hidden for Content Manager and direct route access returns 404. `npx tsc --noEmit` passed. | Include in the next commit with this tracker update, unless already committed separately. |
| 9 Dec 2026 | Project-wide Lint | Resolved ESLint errors and warnings. User confirmed `npm run lint` passes with 0 errors and 0 warnings. | `chore: resolve ESLint warnings across the application` — user-confirmed commit and push; exact hash not provided. |
| 10 Dec 2026 | Healthcare Services — Appointment Acceptance Management | Implemented separate appointment acceptance management with a dedicated permission, server-side validation, active/approved/active-category prerequisites for enabling, independent disabling, audit logging and UI controls. User confirmed all functional tests passed, including role permissions, audit history, duplicate updates, service deactivation/reactivation interactions and existing service workflows. `npx tsc --noEmit` and `npm run lint` passed. | `feat(admin): manage healthcare service appointment acceptance` — commit/push pending user confirmation. |
| 10 Dec 2026 | Implementation Tracker | Updated to record Appointment Acceptance Management as implemented and tested. Next priority changed to Service Pricing and Appointment Modes. | Commit after saving this tracker update. |

---

# 9. Immediate next steps and implementation order

## Current priority: Healthcare Services — Service Pricing and Appointment Modes

Individual Healthcare Service Editing, Activation/Deactivation and Appointment Acceptance Management are now implemented and tested.

The next feature is **Service Pricing and Appointment Modes**.

### 1. Service Pricing and Appointment Modes

- [ ] Review the existing Prisma schema and service creation/editing implementation.
- [ ] Agree on the pricing fields and supported pricing types before implementation.
- [ ] Implement controlled updates to service pricing after creation.
- [ ] Implement controlled updates to supported appointment modes after creation.
- [ ] Enforce the relevant permissions and server-side validation.
- [ ] Record consequential changes in audit logs.
- [ ] Preserve historical appointment snapshots when appointment workflows are implemented.
- [ ] Test valid and invalid updates, role permissions and audit history.

### 2. Professional-Service Assignments

- [ ] Implement assignment management and supported appointment modes.
- [ ] Connect assignments to professional eligibility.
- [ ] Prevent duplicate assignments and preserve relevant history.

### 3. Credential Requirement Management

- [ ] Implement ALL_OF and ANY_OF requirement groups.
- [ ] Implement individual credential requirements within those groups.
- [ ] Connect changes to professional eligibility recalculation.

### 4. Service Image Management

- [ ] Decide on storage and replacement behaviour.
- [ ] Implement upload, replacement and cleanup.

## After Healthcare Services

5. Continue with the outstanding Healthcare Professionals features, starting with professional profile editing.
6. Implement professional eligibility calculation and recalculation.
7. Implement professional locations, availability and exceptions.
8. Return to the Appointments module once the service and professional dependencies are ready.

**Working rule:** We will not jump into all these features at once. We will agree on the next feature, inspect the relevant existing files, implement it, test it and update this tracker before moving on.