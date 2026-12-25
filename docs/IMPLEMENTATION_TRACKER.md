# ZAHI Implementation Tracker

**Project:** Zee Aurora Health Initiative (ZAHI)\
**Last updated:** 25 December 2026\
**Status:** Active development\
**Location:** `docs/IMPLEMENTATION_TRACKER.md`

## 1. Project Overview and Development Decisions

### Technology stack

-   Next.js 16 App Router
-   React 19 and TypeScript
-   Tailwind CSS 4
-   Prisma 7
-   Neon PostgreSQL
-   Better Auth
-   Cloudflare R2 for file storage

### Development decisions

-   Keep implementations simple; avoid unnecessary abstractions and
    over-engineering.
-   Do not use Zod.
-   Use the existing Prisma schema and Neon database.
-   Follow ZAHI branding: primary blue `#0F74BC`, orange `#F4801C`,
    Montserrat, black, grey and white.
-   Use theme variables and design tokens rather than hardcoded brand
    colours.
-   Use approved ZAHI documents for website and organisational wording.
-   Follow the existing permission and audit-log architecture.
-   Work incrementally: inspect existing code, implement one feature,
    test it, then proceed.
-   Use Conventional Commits.

### Important business rules

-   Appointment requests are not automatically confirmed. The process
    involves review, proposal and patient acceptance.
-   Default appointment proposal response window: 48 hours.
    Administrators may choose another expiry.
-   Confirmed appointments receive reminders 24 hours before the
    appointment.
-   Use Africa/Lagos for scheduling and display; store timestamps in
    UTC.
-   Cancel obsolete reminders when an appointment is cancelled or
    rescheduled. Never send reminders for cancelled appointments.
-   Track appointment workload ownership separately from
    healthcare-professional assignment.
-   Website appointment requests initially have no assigned
    administrator.
-   Record administrator assignment and reassignment history.
-   Outstanding appointments owned by deactivated administrators must be
    reassigned.
-   Preserve historical appointment snapshots when service or
    professional settings change.
-   Never silently cancel or modify existing appointments when
    operational settings change.
-   Keep appointment acceptance separate from service activation and
    eligibility approval.
-   A professional may be assigned to multiple services.
-   Each professional-service assignment maintains its own supported
    appointment modes.
-   A professional-service assignment does not automatically establish
    full professional eligibility for appointments.

------------------------------------------------------------------------

## 2. Current Project Status

------------------------------------------------------------------------

Module Status

------------------------------------------------------------------------

Dashboard Overview UI implemented; live data integration not audited

Appointments Database-backed listing, admin creation, details, editing
and cancellation implemented; review workflow and professional
assignment implemented; availability evaluator tested; proposal
creation, temporary slot holds and secure patient response-token/email
creation implemented and integration-tested; patient responses,
confirmation, rescheduling and appointment reminders outstanding

Healthcare Professionals Profiles, credentials, professional-service
assignments, eligibility evaluation, healthcare locations,
professional-location assignments and global/location- specific
availability implemented; availability exception create/view/edit/cancel
workflows implemented and functionally tested; broader edge-case,
permission, accessibility and scheduling verification outstanding

Healthcare Services Core category and service management implemented;
credential requirement management, image upload and server-side image
signature validation implemented; image replacement and cleanup testing
outstanding

Healthcare Locations Database-backed listing, creation, individual
details, editing and activation/deactivation implemented and
functionally tested; role-based access verified

Enquiries Not started

Health Resources Not started

Training Not started

CMS / Content Management Not started

Media Library Not started

Notifications / Background Jobs Foundational email delivery, outbox processing, retry/recovery, worker orchestration and cron API route implemented; route-level test file exists; scheduled invocation, operational monitoring and appointment-specific notification workflows outstanding

Operational Reports Not started

------------------------------------------------------------------------

Modules marked Not started should receive detailed implementation plans
only when development reaches them.

------------------------------------------------------------------------

## 3. Dashboard

### Implemented

-   [x] Dashboard overview page and initial UI.

### Outstanding

-   [ ] Replace placeholder/demo values with live database-backed data.
-   [ ] Connect dashboard metrics to actual operational records.
-   [ ] Implement actionable alerts and links for outstanding work.
-   [ ] Verify role-based visibility.
-   [ ] Test metrics against database records.
-   [ ] Test loading, empty and error states.
-   [ ] Test responsive layout and accessibility.

**Note:** The current extent of live data integration has not been
audited.

------------------------------------------------------------------------

## 4. Appointments

### Current status

The appointments module now uses database-backed records. The admin
workflow includes appointment listing, search and filters, administrator
creation, individual details, editing of eligible requests and
cancellation. Appointment review and the remaining scheduling lifecycle
are not yet implemented.

### 4.1 Implemented appointment request management

-   [x] Replace the demonstration appointment list with database-backed
    appointment records.
-   [x] Implement search by reference, patient name, email and phone.
-   [x] Implement status tabs/counts, service filtering and date
    filtering.
-   [x] Implement pagination and page-size selection.
-   [x] Display patient, service, preferred date/time, professional,
    responsible administrator and status.
-   [x] Implement administrator-created appointment requests.
-   [x] Support ADMIN, PHONE, EMAIL, WHATSAPP and OTHER sources.
-   [x] Capture patient or representative contact details.
-   [x] Capture service, appointment mode, optional location, preferred
    date/time and additional notes.
-   [x] Validate selected service and appointment mode server-side.
-   [x] Create admin requests in REQUESTED status; do not automatically
    assign a healthcare professional, create a proposal or confirm the
    appointment.
-   [x] Record creator and responsible-admin ownership separately from
    healthcare-professional assignment.
-   [x] Record initial status and admin assignment history and write an
    audit-log entry.
-   [x] Implement individual appointment details, including patient and
    contact information, service/scheduling snapshots, ownership, status
    history, assignment history and record metadata.
-   [x] Implement editing for REQUESTED and UNDER_REVIEW appointments.
-   [x] Pre-populate the edit form and persist permitted
    patient/contact, service, mode, location, preferred date/time and
    note changes.
-   [x] Preserve appointment status, creator, responsible administrator,
    professional assignment and privacy acknowledgement during edits.
-   [x] Allow an existing inactive service/location to remain selected
    when editing an appointment, but prevent newly selecting an inactive
    service/location.
-   [x] Record appointment edits with previous/new values in the audit
    log.
-   [x] Enforce server-side read, create and update permissions.

### 4.2 Appointment cancellation

**Implemented and functionally tested**

-   [x] Implement the `appointments.cancel` permission check on the
    server-side cancellation action.
-   [x] Expose the Cancel Appointment action only when the administrator
    has cancellation permission and the appointment is in a cancellable
    status.
-   [x] Allow cancellation from both the appointment details page and
    appointments table.
-   [x] Use a custom cancellation dialog with a required reason; do not
    use browser-native confirmation.
-   [x] Support PATIENT_REQUEST, PROFESSIONAL_UNAVAILABLE,
    LOCATION_UNAVAILABLE, ORGANISATION_CLOSURE, SCHEDULING_CONFLICT,
    DUPLICATE_REQUEST, SERVICE_UNAVAILABLE and OTHER reasons.
-   [x] Restrict cancellation to REQUESTED, UNDER_REVIEW, PROPOSAL_SENT
    and CONFIRMED appointments.
-   [x] Reject cancellation of terminal/non-cancellable statuses.
-   [x] Update the appointment to CANCELLED and persist the cancellation
    reason without deleting the appointment.
-   [x] Record the previous/new status, actor, timestamp and reason in
    appointment status history.
-   [x] Write the `APPOINTMENT_CANCELLED` audit-log entry in the
    cancellation transaction.
-   [x] Use a transaction and conditional status update to protect
    against concurrent cancellation attempts.
-   [x] Release active HELD and CONFIRMED appointment reservations.
-   [x] Withdraw outstanding DRAFT and AWAITING_RESPONSE proposals and
    revoke unused response tokens.
-   [x] Cancel PENDING appointment notification-outbox records.
-   [x] Keep sent or already-processing notifications unchanged; sent
    communications cannot be recalled.
-   [x] Run `npx tsc --noEmit` and `npm run lint` successfully.
-   [x] Functionally test cancellation of a REQUESTED appointment.
-   [x] Verify the appointment status changes to CANCELLED and the
    selected cancellation reason is displayed.
-   [x] Verify status history records the cancellation, administrator
    attribution, timestamp and reason.
-   [x] Verify the `APPOINTMENT_CANCELLED` audit-log entry directly.
-   [x] Verify the cancellation dialog works from the details page and
    appointments table and correct its layout for table usage.

**Deferred cancellation integration tests**

-   [ ] Test proposal withdrawal, response-token revocation and
    reservation release after proposal/hold workflows are implemented.
-   [ ] Test cancellation of appointments in UNDER_REVIEW, PROPOSAL_SENT
    and CONFIRMED states when those workflows can create the relevant
    records.
-   [ ] Test cancellation of pending notification-outbox records when
    notification creation is implemented.
-   [ ] Test cancellation permission across all relevant roles and
    direct server-action denial.
-   [ ] Test concurrent cancellation and terminal-status rejection.

### 4.3 Appointment review and lifecycle

**Review workflow --- implemented**

-   [x] Implement the authorised action to move an appointment from
    REQUESTED to UNDER_REVIEW.
-   [x] Enforce the appointment update permission server-side.
-   [x] Use a conditional status update inside a database transaction so
    concurrent or stale review attempts cannot silently overwrite a
    changed status.
-   [x] Record the status transition in appointment history and the
    audit log.
-   [x] Keep review separate from professional assignment and
    scheduling: starting review does not assign a professional, create a
    proposal, reserve a slot or confirm an appointment.

**Outstanding lifecycle work**

-   [ ] Implement the remaining valid server-side status transitions and
    prevent unsupported transitions.
-   [ ] Support the implemented status model: REQUESTED, UNDER_REVIEW,
    PROPOSAL_SENT, CONFIRMED, COMPLETED, CANCELLED, DECLINED, NO_SHOW
    and VOIDED.
-   [x] Record status-transition actor, previous/new status, timestamp
    and applicable reason for the implemented review and cancellation
    workflows.
-   [ ] Complete the remaining append-only appointment history
    workflows.
-   [ ] Preserve the distinction between CANCELLED and VOIDED.
-   [ ] Restrict voiding to authorised roles and require a reason.
-   [ ] Never delete appointment records.

### 4.4 Administrator workload and assignment

-   [x] Track workload ownership separately from professional
    assignment.
-   [x] Admin-created requests are owned by the creating administrator.
-   [x] Record initial admin assignment history.
-   [ ] Start public website requests unassigned.
-   [ ] Implement authorised workload-owner assignment and reassignment.
-   [ ] Record workload-owner reassignment history.
-   [ ] Identify outstanding appointments owned by deactivated
    administrators.
-   [ ] Require reassignment of their outstanding appointments.
-   [ ] Show unassigned requests, administrator workload and
    action-required appointments on the dashboard.

**Professional assignment --- implemented and functionally tested**

-   [x] Implement professional assignment for appointments in
    UNDER_REVIEW status.
-   [x] Use current professional/service eligibility evaluation,
    appointment-mode compatibility and location assignment checks.
-   [x] Prevent assigning a professional who is not approved and
    operationally active, is not actively assigned to the service, is
    ineligible for the service, or does not support the selected
    appointment mode.
-   [x] Keep professional assignment separate from administrator
    workload ownership.
-   [x] Record assignment history and audit logging.
-   [x] Require a reason when replacing an existing professional
    assignment.
-   [x] Use a transaction and concurrency-safe update behaviour for
    assignment changes.
-   [x] Restrict assignment to UNDER_REVIEW for the current workflow.
-   [x] Do not treat professional assignment as a reservation or
    confirmation; availability is checked later when proposing a slot.
-   [x] Functionally test the professional assignment workflow.

**Assignment constraints for later lifecycle work**

-   [ ] Before allowing reassignment after a proposal is sent, withdraw
    the outstanding proposal, release its reservation and revoke its
    unused response token.
-   [ ] Confirmed appointments must use the rescheduling workflow rather
    than ordinary professional reassignment.
-   [ ] Do not automatically cancel existing appointments if
    professional eligibility later changes; flag affected records for
    administrator review.

### 4.5 Professional selection and availability

**Availability evaluation --- implemented as a server-side pre-check**

-   [x] Create `evaluate-appointment-availability.ts` to evaluate a
    proposed appointment slot against the current professional, service,
    professional-service assignment and eligibility rules.
-   [x] Validate the supplied appointment interval and service default
    duration.
-   [x] Calculate the reserved interval using the service buffer after
    the appointment.
-   [x] Interpret appointment dates and times using Africa/Lagos.
-   [x] Check professional location assignment and active location
    status when a location is supplied; require a location for
    IN_PERSON.
-   [x] Check active organisation-wide, location-wide and
    professional-specific availability exceptions.
-   [x] Check global and location-specific regular availability using
    the agreed location/mode rules.
-   [x] Check overlapping HELD and CONFIRMED appointment reservations.
-   [x] Keep the evaluator as a pre-check; proposal/reservation creation
    must still be transactional and protected by the database exclusion
    constraint.

**Important scheduling decisions**

-   The service buffer is applied after the appointment. For example, an
    appointment ending at 11:00 with a 15-minute buffer reserves the
    professional until 11:15.
-   The full appointment-plus-buffer interval must fit inside
    availability and must be checked for reservation conflicts.
-   Use half-open reservation intervals `[)` so adjacent bookings are
    permitted when the earlier reserved interval ends exactly when the
    next appointment begins.
-   Global IN_PERSON availability applies to every active location to
    which the professional is assigned. Location-specific availability
    applies only at its linked location.
-   Location-wide exceptions also block HOME_VISIT appointments when the
    appointment is associated with that location.
-   Only ACTIVE availability exceptions block a proposed slot.
-   Expired HELD reservations must be explicitly transitioned to EXPIRED
    by the proposal workflow; an elapsed `expiresAt` value alone does
    not change the reservation status.
-   Professional assignment does not check calendar availability. The
    availability evaluator is used later when selecting/proposing a
    slot.

**Integration testing --- completed (24 December 2026)**

-   [x] Add a reusable fixture in
    `tests/appointments/fixtures/appointment-availability.ts` that
    creates isolated test records and cleans up dependent records in a
    safe order.
-   [x] Add database-backed integration tests in
    `tests/appointments/availability/evaluate-appointment-availability.integration.test.ts`.
-   [x] Verify valid appointment availability and invalid
    interval/duration rejection.
-   [x] Verify professional existence, profile approval and operational
    status checks.
-   [x] Verify service existence, activation and eligibility checks.
-   [x] Verify professional-service assignment and assignment status.
-   [x] Verify service and professional-assignment appointment-mode
    compatibility.
-   [x] Verify IN_PERSON location requirements, professional-location
    assignment status and healthcare location status.
-   [x] Verify active organisation-wide, location-wide,
    professional-wide and professional-and-location availability
    exceptions.
-   [x] Verify location-scoped exceptions do not block appointments
    outside their selected location.
-   [x] Verify cancelled availability exceptions do not block
    appointments.
-   [x] Run the integration suite against the isolated Neon `testing`
    branch: 30 tests passed (24 December 2026).

**Outstanding**

-   [x] Extend evaluator integration coverage for overlapping HELD and
    CONFIRMED reservation conflicts, expired HELD status handling,
    non-blocking EXPIRED/RELEASED reservations, non-overlapping and
    adjacent reservations, and reservation exclusion parameters.
-   [ ] Decide whether proposal scheduling should use appointment
    duration and buffer snapshots rather than current service settings.
-   [ ] Review whether virtual appointments with a supplied location
    should require an active professional-location assignment.
-   [x] Verify the evaluator's `appointmentId` and
    `excludeReservationId` exclusion behaviour with integration tests.
-   [ ] Implement transactional reservation creation and retain the
    database-level double-booking protection.
-   [ ] Implement minimum notice and maximum booking-window rules.
-   [ ] Support authorised scheduling overrides with reasons where
    permitted.

### 4.6 Appointment proposals and patient responses

**Proposal creation --- implemented and integration-tested**

-   [x] Implement administrator appointment proposal creation.
-   [x] Create the temporary slot reservation as part of proposal
    creation, retaining the database-level reservation protection.
-   [x] Generate a secure patient response token and store its hash rather
    than the raw token.
-   [x] Create the proposal communication through the notification
    outbox, with the response link/token protected in the notification
    payload.
-   [x] Reject a second proposal when the appointment already has a
    proposal.
-   [x] Reject proposal creation when the requested slot is already
    reserved.
-   [x] Require the appointment to be in UNDER_REVIEW before proposal
    creation.
-   [x] Require a patient contact email for the proposal communication.
-   [x] Reject invalid proposed dates before creating database records.
-   [x] Reject requests for appointments that do not exist.
-   [x] Enforce authentication and the appointment update permission.
-   [x] Run the proposal-creation integration suite against the isolated
    Neon `testing` branch: **9 tests passed; 0 failed**.
-   [x] Run `npx tsc --noEmit` and `npm run lint` successfully after the
    proposal-creation implementation.

**Patient response workflow --- outstanding**

-   [ ] Confirm and implement the default 48-hour response window.
-   [ ] Allow authorised administrators to override the expiry.
-   [ ] Implement patient acceptance and decline using the secure
    response-token link.
-   [ ] Validate token hash, expiry, proposal state and appointment state.
-   [ ] Recheck professional eligibility and slot availability before
    acceptance.
-   [ ] Handle expired or released temporary reservations safely.
-   [ ] Make acceptance atomic to prevent double booking.
-   [ ] On acceptance, confirm the appointment and transition the
    reservation to its confirmed state.
-   [ ] On decline, release the temporary reservation and return the
    appointment to UNDER_REVIEW.
-   [ ] Revoke or consume response tokens after a successful response and
    prevent replay.
-   [ ] Test invalid, expired, reused and revoked tokens, plus concurrent
    acceptance/decline attempts.

### 4.7 Rescheduling and cancellation integration

-   [ ] Implement staff-managed patient rescheduling requests.
-   [ ] Preserve the original confirmed slot until the replacement
    proposal is accepted.
-   [ ] Hold replacement slots while proposals are active.
-   [x] Implement the core administrator cancellation action and
    cancellation history/audit logging (see 4.2).
-   [x] Implement cancellation-side handling for existing reservation,
    proposal, response-token and pending notification records.
-   [ ] Functionally test proposal/hold/token cleanup once those
    workflows exist.
-   [ ] Ensure cancellation leaves no active reminders.
-   [ ] Notify relevant patient contacts after applicable changes.

### 4.8 Scheduling and reminders

-   [ ] Use Africa/Lagos for scheduling and display.
-   [ ] Store timestamps in UTC.
-   [ ] Snapshot service duration and buffer at confirmation.
-   [ ] Support authorised appointment-specific duration/buffer
    overrides.
-   [ ] Implement reminders 24 hours before confirmed appointments.
-   [ ] Never send reminders for cancelled appointments.
-   [ ] Cancel obsolete reminders and schedule replacements after
    rescheduling.
-   [ ] Track delivery attempts, failures and retries.
-   [ ] Handle appointments confirmed within 24 hours without scheduling
    stale reminders.
-   [ ] Create manual follow-up tasks when required contact channels are
    unavailable.

### 4.9 Appointment testing

**Automated test foundation --- implemented**

-   [x] Install Vitest 4.1.12 as a development dependency.
-   [x] Add `npm test` (`vitest run`) and `npm run test:watch` scripts.
-   [x] Configure Vitest with the project `@/` path alias and Node test
    environment.
-   [x] Add unit tests for the extracted appointment availability
    utility functions.
-   [x] Verify interval validation, expected duration, post-appointment
    buffer calculation, Lagos date/time conversion and
    availability-window boundaries.
-   [x] Run `npm test`: 2 test files and 13 tests passed (23 December
    2026).
-   [x] Run `npx tsc --noEmit` successfully after the availability
    evaluator refactor (23 December 2026).
-   [x] Run `npm run lint` successfully after the availability evaluator
    refactor (23 December 2026).
-   [x] Create a dedicated Neon `testing` branch from `development` for
    future integration tests.
-   [x] Create a separate `.env.test` configuration using the testing
    branch's pooled `DATABASE_URL` and direct `DIRECT_URL`.
-   [x] Add a `DATABASE_BRANCH=testing` marker and Vitest configuration
    checks to prevent running tests without the expected test
    environment and connection endpoint types.
-   [x] Confirm `.env*` is ignored by Git, protecting `.env.test` and
    database credentials.

**Important testing boundary**

-   The utility suite contains 12 unit tests, and `tests/setup.test.ts`
    is a Vitest setup/smoke test rather than an appointment
    business-rule test.

-   The evaluator now has 22 passing database-backed integration tests
    against the isolated Neon `testing` branch (24 December 2026).

-   The current integration suite covers professional/service
    eligibility, modes, location validation and availability exception
    scopes. Regular availability boundary, buffer-boundary and
    reservation-conflict integration coverage remains outstanding.

-   [x] Test database-backed listing, search, status tabs, service/date
    filters and clear-filter behaviour.

-   [x] Test administrator appointment creation and persistence.

-   [x] Test appointment details navigation and displayed record
    history.

-   [x] Test editing, field pre-population, persistence and validation.

-   [x] Test retaining an existing inactive service/location and
    preventing newly selecting inactive options.

-   [x] Verify appointment edit audit logging.

-   [x] Test cancellation from the details page and appointments table.

-   [x] Test required cancellation reason and successful cancellation.

-   [x] Verify cancellation status history, administrator attribution
    and audit logging.

-   [x] Run `npx tsc --noEmit` and `npm run lint` after the cancellation
    implementation.

-   [ ] Test pagination with enough records to cross a page boundary.

-   [ ] Test appointment review and status transitions.

-   [x] Test professional assignment for an UNDER_REVIEW appointment.

-   [ ] Test reassignment edge cases and reason validation more broadly.

-   [x] Test professional eligibility, service/assignment modes,
    location validation and availability exception scope handling
    through the evaluator's 30 passing Neon integration tests.

-   [ ] Extend evaluator integration tests for HELD/CONFIRMED
    reservation conflicts and reservation exclusion behaviour.

-   [ ] Test proposal expiry and token security.

-   [ ] Test patient acceptance and decline.

-   [ ] Test rescheduling and preservation of the original confirmed
    slot.

-   [ ] Test proposal withdrawal, reservation release and token
    revocation after cancellation.

-   [ ] Test reminder invalidation, notification failures, retries and
    idempotency.

-   [ ] Test concurrent booking and double-booking protection.

-   [ ] Test timezone handling and reminder scheduling.

-   [ ] Test role permissions across all appointment actions.

**Dependencies:** Healthcare Services, Healthcare Professionals,
eligibility, locations and availability.

------------------------------------------------------------------------

## 5. Healthcare Locations

### Current status

Healthcare Locations management is implemented using the existing
`HealthcareLocation` Prisma model and Neon database. Administrators can
create, list, view, edit, activate and deactivate locations. The
workflow uses server-side permission checks and audit logging. Four
fictional development locations have been created for testing.

### 5.1 Location management

**Implemented**

-   [x] Inspect the existing `HealthcareLocation` model, relationships,
    constraints and database state; reuse the existing schema without a
    migration.
-   [x] Inspect existing admin navigation, permissions, data access and
    audit-log conventions.
-   [x] Implement a database-backed healthcare locations listing.
-   [x] Display location name, generated slug, type, address, related
    professional and appointment counts, and active/inactive status.
-   [x] Implement location creation with server-side validation for
    required name, type and address fields.
-   [x] Support optional description, additional address details and
    contact information.
-   [x] Generate URL-friendly slugs from location names.
-   [x] Handle duplicate slug/name conflicts and return a user-friendly
    validation message.
-   [x] Create new locations as inactive by default.
-   [x] Implement individual location detail viewing.
-   [x] Display location information, contact details, status,
    timestamps and related-record counts on the individual details page.
-   [x] Implement editing of existing locations with current values
    pre-populated in the form.
-   [x] Persist location edits and verify saved changes remain after
    reloading the details page.
-   [x] Reject an edit that attempts to use the exact name of another
    existing location.
-   [x] Keep active/inactive status separate from ordinary location
    information editing.
-   [x] Implement activation and deactivation without deleting the
    location record or its relationships.
-   [x] Record location creation, updates and status changes in the
    audit log.
-   [x] Add server-side permission checks for reading, creating, editing
    and changing location status.
-   [x] Preserve location records and relationships; permanent deletion
    is not provided.
-   [x] Add the Healthcare Locations item to admin navigation for roles
    with location-read permission.

### 5.2 Healthcare Locations permissions

The implemented and tested access model is:

Role Read/view Create Edit Activate/deactivate

------------------------------------------------------------------------

Super Admin Yes Yes Yes Yes Admin Yes Yes Yes Yes Appointment Manager
Yes No No No Content Manager No No No No

-   [x] Verify Super Admin can view and manage locations.
-   [x] Verify Admin can view and manage locations.
-   [x] Verify Appointment Manager can view location records but cannot
    create, edit, activate or deactivate them.
-   [x] Verify Content Manager has no access to the Healthcare Locations
    module.
-   [x] Enforce permissions on the server; hiding navigation items and
    action buttons is not treated as the security boundary.

### 5.3 Healthcare Locations testing

**Functional testing completed**

-   [x] Create multiple healthcare locations with different location
    types and realistic test information.
-   [x] Verify created locations appear in the database-backed listing.
-   [x] Verify new locations start as inactive.
-   [x] Verify duplicate location creation is rejected with a
    user-friendly error.
-   [x] Verify individual location detail pages load and display the
    selected location's information.
-   [x] Verify the Edit Location action is available to authorised
    administrators.
-   [x] Verify Appointment Manager can view details without edit access.
-   [x] Verify Content Manager cannot access the module.
-   [x] Verify location information can be edited and changes persist
    after saving and reloading.
-   [x] Verify duplicate-name edits are rejected and the existing record
    is not overwritten.
-   [x] Verify activation and deactivation update the displayed status.
-   [x] Verify validation errors use the ZAHI danger/danger-muted theme
    tokens.
-   [x] Run `npx tsc --noEmit`.
-   [x] Run `npm run lint`.

**Outstanding**

-   [ ] Test invalid and missing required fields systematically across
    all location form fields.
-   [ ] Test location search, filters, status tabs and pagination with a
    broader set of representative records.
-   [ ] Verify audit-log entries directly for creation, editing and
    status changes.
-   [ ] Review deactivation behaviour when active professional
    assignments, availability schedules or future appointments depend on
    a location. Preserve related records and relationships; do not
    silently delete or modify them.
-   [ ] Ensure inactive locations are excluded from new professional
    assignments and location-specific availability.
-   [ ] Complete responsive behaviour and accessibility testing.
-   [ ] Test location edit slug changes with a new unique name and
    verify the resulting details route.
-   [ ] Review address formatting and avoid duplicated locality/country
    text where address components overlap.

### 5.4 Dependencies and implementation notes

-   Healthcare Locations management is complete enough to proceed with
    Professional Location Assignments.
-   Four fictional locations were created for development testing:
    `ZAHI Community Health Centre`, `ZAHI Community Outreach Centre`,
    `ZAHI Family Medical Clinic` and `ZAHI Specialist Hospital`.
-   These are development records and must be reviewed or replaced with
    verified operational locations before production.
-   Locations are not permanently deleted. Deactivation preserves
    historical records and relationships.
-   Location status is managed separately from descriptive, address and
    contact information editing.
-   Appointment Manager has read-only access. Content Manager has no
    access to this module.
-   Professional Location Assignments have already been started in code
    and should now be reviewed and completed against this implemented
    locations workflow.
-   Location-specific availability and appointment integration remain
    dependent on Professional Location Assignments.

------------------------------------------------------------------------

## 6. Healthcare Professionals

### 6.1 Professional profiles

**Implemented**

-   [x] Create professional profiles.
-   [x] Upload professional profile images to R2.
-   [x] List professionals from the database.
-   [x] Search by name, job title and specialty.
-   [x] Filter by profile and operational status.
-   [x] Paginate professional lists and change page size.
-   [x] View professional details.
-   [x] Approve or reject profiles; rejection requires a reason.
-   [x] Activate and deactivate professionals; deactivation requires a
    reason.
-   [x] Prevent activation unless the profile is approved.
-   [x] Edit existing professional profiles.
-   [x] Update first name, last name, job title, email, phone, specialty
    and bio.
-   [x] Preserve existing profile information when optional fields are
    not changed.
-   [x] Support profile image replacement through profile editing.
-   [x] Preserve the existing profile image when no replacement is
    selected.
-   [x] Preview a selected replacement image before saving.
-   [x] Allow administrators to cancel a selected image replacement.
-   [x] Validate image format and maximum file size in the profile edit
    form.
-   [x] Add profile-editing permission checks.
-   [x] Enforce image upload permissions separately from profile update
    permissions.
-   [x] Record profile updates in the audit log, including previous and
    new values.
-   [x] Delete the previous profile image after a successful
    replacement.
-   [x] Handle uploaded image cleanup when the profile update fails.
-   [x] Align the profile image upload UI with the credential document
    upload styling.

**Outstanding**

-   [x] Add server-side JPEG, PNG and WebP signature validation to the
    professional image upload endpoint.
-   [x] Test valid image uploads and rejection of renamed or
    MIME-mismatched files; confirm rejected files are not uploaded to
    R2.
-   [ ] Test image upload failure and cleanup edge cases.
-   [ ] Complete broader profile-editing permission tests across
    relevant roles.

### 6.2 Credentials and supporting documents

**Implemented**

-   [x] Create and edit professional credentials.
-   [x] Support degree, professional licence, specialist certification,
    training certificate and other credential types.
-   [x] Capture issuing body, registration number, issue date and expiry
    date.
-   [x] Support PENDING, VERIFIED, REJECTED, REVOKED and SUSPENDED
    states.
-   [x] Record verification method, reference/notes, reviewer and
    outcome.
-   [x] Require reasons for negative verification outcomes.
-   [x] Prevent document uploaders from reviewing their own documents or
    verifying associated credentials.
-   [x] Upload PDF, JPEG and PNG documents to private R2 storage.
-   [x] Validate file type, signature and maximum size in the upload
    action.
-   [x] Maintain document versions and predecessor relationships.
-   [x] Preserve previously accepted documents while replacements are
    pending or rejected.
-   [x] Accept or reject uploaded documents with review history.
-   [x] Retrieve private documents through authenticated,
    permission-protected routes.
-   [x] Support inline viewing and download.
-   [x] Keep document acceptance separate from credential verification.
-   [x] Reset verified credentials to PENDING when their details are
    edited.

**Completed file-integrity and retrieval checks**

-   [x] Add server-side size and file-signature validation when
    retrieving private credential documents from R2.
-   [x] Verify retrieved object size against database metadata before
    returning the document.
-   [x] Verify retrieved PDF, JPEG and PNG signatures against the stored
    MIME type.
-   [x] Preserve authenticated, permission-protected inline viewing and
    download behaviour.
-   [x] Test credential document viewing and downloading.
-   [x] Add and upload a further credential with supporting documents
    for a newly approved and activated healthcare professional to
    confirm the credential flow works.

**Outstanding testing and refinements**

-   [ ] Test complete credential lifecycle: create, upload, review,
    verify, edit and re-verify.
-   [ ] Test replacement uploads, rejection, acceptance, version history
    and preservation of accepted versions.
-   [ ] Test independent-review restrictions.
-   [ ] Test private document retrieval for authorised and unauthorised
    roles.
-   [ ] Test R2 cleanup when professional creation fails after image
    upload.
-   [ ] Test upload and database failure handling for credential
    documents.
-   [ ] Review audit-log coverage for professional and credential
    changes.
-   [ ] Review accessible error announcements in credential review
    forms.

### 6.3 Professional eligibility

**Implemented**

-   [x] Implement dynamic professional eligibility calculation without
    introducing a separate eligibility table or migration.
-   [x] Evaluate professional profile approval and operational status.
-   [x] Evaluate service eligibility approval, activation, appointment
    acceptance and active category status.
-   [x] Evaluate required credential types, names and issuing bodies
    using the configured matching rules.
-   [x] Evaluate credential verification status, issue dates and expiry
    dates.
-   [x] Support ALL_OF groups, requiring every credential in the group
    to match.
-   [x] Support ANY_OF groups, requiring at least one credential in the
    group to match.
-   [x] Require every configured requirement group to pass.
-   [x] Evaluate that assignment appointment modes are valid and
    supported by the service.
-   [x] Keep administrative assignment status separate from professional
    eligibility; an active assignment may remain active while
    ineligible.
-   [x] Prevent ineligible professionals from being newly assigned to a
    service.
-   [x] Recheck current professional credentials and service
    requirements server-side when creating a service assignment.
-   [x] Recalculate and display eligibility for existing assignments
    when professional details are fetched.
-   [x] Restore eligibility when credential mismatches are corrected and
    the affected credential is verified again.

**Outstanding / deferred**

-   [ ] Automatically refresh the professional details page and
    assignment UI after credential mutations without requiring a manual
    browser refresh.
-   [ ] Connect eligibility changes to appointment workflows and flag
    affected existing appointments for review; do not automatically
    cancel them.
-   [ ] Evaluate location requirements when professional locations and
    appointment workflows are implemented.
-   [ ] Consider exceptional overrides only if an approved business need
    arises; any override must be restricted, justified, time-limited and
    audited, and must never bypass legal/regulatory requirements.

**Eligibility rules and implementation notes**

-   Eligibility is calculated per professional-service assignment, not
    as a single global professional status.
-   Assignment activation/deactivation is an administrator-controlled
    state separate from eligibility.
-   An active but ineligible assignment must not be used for new
    appointment assignments.
-   Existing appointments must not be automatically cancelled if
    eligibility later changes; affected appointments should be flagged
    for administrator review once appointment workflows exist.
-   Credential document acceptance is separate from credential
    verification. Eligibility relies on the credential's verification
    status.
-   Editing a verified credential resets it to PENDING and requires
    re-verification.
-   Availability is separate from eligibility; an eligible professional
    is not necessarily available for a requested slot.
-   Credential matching is exact for credential type and normalised
    (trimmed and case-insensitive) for configured credential name and
    issuing body.
-   Location eligibility remains outstanding until professional
    locations and appointment workflows are implemented.

### 6.4 Professional-service assignments

**Implemented**

-   [x] Assign healthcare services to approved, active professionals.
-   [x] Allow one professional to have multiple service assignments.
-   [x] Prevent duplicate assignments for the same professional and
    service.
-   [x] Configure supported appointment modes independently for each
    assignment.
-   [x] Restrict assignment modes to those supported by the associated
    healthcare service.
-   [x] List existing assignments on the professional detail page.
-   [x] Provide eligible services for new assignments.
-   [x] Edit appointment modes on existing assignments.
-   [x] Activate and deactivate assignments without deleting historical
    records.
-   [x] Require a reason when deactivating an assignment.
-   [x] Recheck professional and service prerequisites when reactivating
    an assignment.
-   [x] Record assignment creation, mode changes and status changes in
    the audit log.
-   [x] Enforce server-side `professionals.manageServices` permission.
-   [x] Allow Super Admin and Admin to manage assignments.
-   [x] Allow Appointment Managers to view professionals and assignments
    without management access.
-   [x] Keep Content Managers outside the Healthcare Professionals
    module.
-   [x] Preserve existing assignment records when deactivated.

**Functional testing completed**

-   [x] Create an assignment and verify persistence after refresh.
-   [x] Assign multiple services to the same professional.
-   [x] Add and edit modes independently for different assignments.
-   [x] Verify that unsupported appointment modes cannot be selected.
-   [x] Verify that an assignment with a single supported service mode
    exposes only that mode.
-   [x] Verify duplicate assignment prevention.
-   [x] Verify Appointment Manager read-only access.
-   [x] Verify Appointment Manager cannot create or manage assignments.
-   [x] Verify deactivation is rejected without a reason.
-   [x] Verify deactivation succeeds with a reason.
-   [x] Verify reactivation succeeds when prerequisites are satisfied.
-   [x] Verify an active assignment can remain active while the
    professional is ineligible.
-   [x] Verify eligibility is restored after correcting credential
    name/issuing-body mismatches and re-verifying the credential.
-   [x] Run `npx tsc --noEmit`.
-   [x] Run `npm run lint`.

**Important distinction:** Assignment status and professional
eligibility are separate. An assignment may remain administratively
active while ineligible, but it must not be used for new appointments
until eligibility is restored. Location restrictions remain outstanding.

### 6.5 Professional locations

**Implemented**

-   [x] Review and reuse the existing `ProfessionalLocation` model,
    relationships and constraints; no new Prisma model or migration was
    required for the assignment workflow.
-   [x] Complete the professional-location assignment workflow against
    the existing Healthcare Locations management module.
-   [x] Assign approved, operationally active professionals to active
    healthcare locations.
-   [x] Prevent duplicate assignments; reuse/reactivate an existing
    inactive assignment rather than creating a duplicate.
-   [x] Implement assignment activation and deactivation.
-   [x] Require a reason when deactivating an assignment.
-   [x] Prevent activation when the professional is not approved and
    operationally active or the healthcare location is inactive.
-   [x] Preserve assignment records and relationships; deactivation does
    not delete the assignment.
-   [x] Record assignment creation and status changes in the audit log.
-   [x] Enforce server-side permissions and role restrictions.
-   [x] Expose professional location assignments in the professional
    detail workflow for authorised roles.

**Functional testing completed**

-   [x] Test assignment creation and persistence.
-   [x] Test duplicate assignment prevention.
-   [x] Test deactivation with a required reason.
-   [x] Test reactivation when professional and location prerequisites
    are satisfied.
-   [x] Verify activation is rejected when the professional or location
    is inactive/ineligible.
-   [x] Verify inactive assignments and their location relationships are
    preserved.
-   [x] Verify audit-log records for assignment changes.
-   [x] Verify role-based access and server-side permission enforcement.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.

**Implementation notes**

-   An inactive assignment/location already associated with an existing
    availability schedule is not silently removed from that schedule.
-   Existing associations are preserved unless an authorised
    administrator explicitly changes the schedule's scope or location.
-   Location-specific availability can only be newly created against an
    active assignment and active healthcare location.

### 6.6 Professional availability and exceptions

**Implemented**

-   [x] Create the admin Availability page and retrieve schedule records
    from the database.
-   [x] Display professional, location/global scope, appointment mode,
    day, working hours, effective period and active status.
-   [x] Add All, Active and Inactive status tabs.
-   [x] Add search by professional and location.
-   [x] Add appointment-mode filtering.
-   [x] Add pagination to the availability listing.
-   [x] Implement global availability schedule creation for approved,
    operationally active professionals.
-   [x] Support multiple days and time periods through separate schedule
    records.
-   [x] Support optional effective-from and effective-until dates.
-   [x] Validate submitted days, appointment modes, times and
    effective-date ranges server-side.
-   [x] Prevent end times that are not later than start times.
-   [x] Implement schedule editing while preserving the current
    active/inactive status.
-   [x] Implement activation and deactivation of schedules.
-   [x] Apply overlap and effective-date validation consistently to
    creation, editing and reactivation.
-   [x] Implement location-specific schedules linked to an existing
    professional-location assignment and healthcare location.
-   [x] Preserve global schedule behaviour; a null
    `professionalLocationId` represents a global schedule.
-   [x] Restrict location-specific schedules to IN_PERSON mode.
    HOME_VISIT and VIRTUAL schedules remain global.
-   [x] Require an active professional-location assignment and active
    healthcare location when creating a new location-specific schedule.
-   [x] Preserve an existing schedule's association with an inactive
    assignment/location unless an administrator explicitly changes its
    scope or location.
-   [x] Display location details for location-specific schedules and
    identify schedules whose linked assignment/location has become
    inactive.
-   [x] Reject overlapping active schedules for the same professional
    and weekday across all locations and appointment modes when their
    time periods and effective-date windows overlap.
-   [x] Allow adjacent time periods that do not overlap.
-   [x] Record schedule creation, updates and status changes in the
    audit log within database transactions.
-   [x] Enforce server-side availability read, create, update and
    deactivate permissions.
-   [x] Reuse the existing Prisma availability and location-assignment
    models for the application workflows.

**Application-level functional testing completed**

-   [x] Test global schedule creation and editing.
-   [x] Test location-specific schedule creation and editing.
-   [x] Test that HOME_VISIT and VIRTUAL schedules are global-only.
-   [x] Test that location-specific IN_PERSON schedules require an
    active professional-location assignment and active location.
-   [x] Test that overlapping schedules are rejected across different
    locations.
-   [x] Test that overlapping schedules are rejected across different
    appointment modes.
-   [x] Test that global and location-specific schedules cannot overlap.
-   [x] Test that adjacent time periods are accepted.
-   [x] Test effective-date overlap handling, including ongoing and
    future-dated periods.
-   [x] Test schedule activation/deactivation and reactivation checks.
-   [x] Test that inactive assignments or locations prevent activation
    where required.
-   [x] Test that restoring the assignment/location allows activation
    when all other prerequisites are satisfied.
-   [x] Test that editing an existing schedule with an inactive linked
    assignment preserves its association unless the administrator
    explicitly changes it.
-   [x] Verify audit-log records for availability operations.
-   [x] Run `npx tsc --noEmit` and `npm run lint` after the availability
    UI, actions and permission changes.

**Database-level overlap protection**

-   [x] Check existing active availability records for conflicts before
    adding the database constraint; the read-only conflict query
    returned no rows.
-   [x] Confirm the Neon database is PostgreSQL 18.7.
-   [x] Confirm the `btree_gist` extension is installed (version 1.8).
-   [x] Confirm the relevant column types in
    `professional_availabilities`.
-   [x] Add migration
    `20261220120000_prevent_professional_availability_overlaps`.
-   [x] Deploy the migration successfully to Neon.
-   [x] Verify that PostgreSQL created the
    `professional_availabilities_no_overlap` exclusion constraint
    (`contype = 'x'`).
-   [x] Enforce the database rule for active schedules with the same
    professional and weekday when both their time ranges and effective
    date ranges overlap, regardless of location or appointment mode.
-   [x] Use half-open time ranges `[)` so adjacent schedules are
    allowed.
-   [x] Use inclusive effective-date ranges `[]`; null date boundaries
    represent unbounded periods.
-   [ ] Directly test database rejection of an overlapping insert/update
    and acceptance of an adjacent schedule using rollback-safe test
    transactions. The constraint has been deployed and its definition
    verified, but these direct behaviour tests have not yet been run.

**Availability permissions and role testing completed**

-   [x] Super Admin and Admin can list, create, edit, activate and
    deactivate schedules.
-   [x] Appointment Manager can view the Availability page and schedule
    list but cannot create, edit, activate or deactivate schedules.
-   [x] Content Manager does not see the Availability navigation item
    and receives 404 for direct access.
-   [x] Verify server-side permission checks on create, edit and status
    actions; UI visibility is not the security boundary.
-   [x] Align Availability and professional-management sidebar
    visibility with the actual role permissions, while retaining
    server-side authorization for direct requests.
-   [x] Verify Appointment Manager read-only access and Content Manager
    denial for the applicable professional/availability management
    routes.

### Availability Exceptions

**Implemented**

-   [x] Add the Availability Exceptions admin module and its routes.
-   [x] Implement availability exception creation.
-   [x] Support organisation-wide, location-wide and
    professional-specific exception scopes.
-   [x] Support annual leave, sick leave, training, personal time,
    organisation closure and other exception types.
-   [x] Support all-day and timed exceptions.
-   [x] Support inclusive start and end dates.
-   [x] Support optional location selection for professional-specific
    exceptions, limited to the professional's assigned locations.
-   [x] Support optional notes with a 1,000-character limit.
-   [x] Apply Africa/Lagos timezone interpretation to exception dates
    and times in the form.
-   [x] Implement the availability exceptions listing/viewing workflow.
-   [x] Implement the individual exception detail route.
-   [x] Test the create availability exception workflow.
-   [x] Test the availability exception viewing workflow.

**Edit workflow --- implemented and functionally tested**

-   [x] Add the individual exception edit route.
-   [x] Add data retrieval for the selected exception and edit-form
    data.
-   [x] Create the `update-availability-exception.ts` server action.
-   [x] Resolve the TypeScript issue caused by passing unsupported
    `oldValues` to the Prisma `AuditLog` create input.
-   [x] Complete the edit form and connect it to the update action.
-   [x] Verify existing exception values are correctly pre-populated.
-   [x] Test successful edits and verify changes persist after reloading
    and reopening the exception.
-   [x] Test validation failures and confirm rejected updates do not
    change database values.
-   [x] Test scope changes and the corresponding professional/location
    selection behaviour.
-   [x] Verify audit-log entries for successful exception updates.
-   [x] Run `npm run lint` and `npx tsc --noEmit` successfully.

**Cancellation workflow --- implemented and functionally tested**

-   [x] Add and deploy migration
    `20261220143716_add_availability_exception_cancellation` to Neon.
-   [x] Implement the `cancel-availability-exception.ts` server action.
-   [x] Enforce the `availabilityExceptions.cancel` permission
    server-side.
-   [x] Restrict cancellation to ACTIVE exceptions.
-   [x] Soft-cancel the exception by setting status to `CANCELLED` and
    recording `cancelledAt` and `cancelledById`.
-   [x] Preserve the cancelled exception record and its history.
-   [x] Write the `AVAILABILITY_EXCEPTION_CANCELLED` audit log in the
    same database transaction as the status change.
-   [x] Add a custom confirmation modal; avoid browser-native
    `window.confirm`.
-   [x] Keep the record unchanged when the administrator dismisses the
    confirmation.
-   [x] Refresh the list after successful cancellation and show
    feedback.
-   [x] Display cancelled exceptions in the Cancelled tab.
-   [x] Display cancellation details on the individual exception page.
-   [x] Hide Edit and Cancel actions for cancelled exceptions.
-   [x] Verify the database status changes to `CANCELLED`.
-   [x] Verify the cancellation audit-log entry is captured.
-   [x] Run `npx tsc --noEmit` and `npm run lint` successfully.
-   [x] Commit and push the cancellation workflow.

**Availability exception database and scheduling follow-up**

-   [ ] Verify exception validation against existing availability
    schedules and other exceptions.
-   [ ] Confirm how exceptions affect available appointment slots once
    appointment workflows are implemented.
-   [ ] Check confirmed bookings and active holds before changing or
    deactivating schedules once appointment workflows exist.
-   [ ] Flag conflicts for review rather than silently changing existing
    appointments.
-   [ ] Test all-day and timed exception boundaries, including multi-day
    periods and timezone handling.
-   [ ] Test exception permissions and role-based access.
-   [ ] Complete responsive and accessibility checks.

**Other outstanding Availability work**

-   [ ] Directly test database rejection of an overlapping availability
    insert/update and acceptance of an adjacent schedule using
    rollback-safe test transactions.
-   [ ] Complete broader responsive and accessibility checks for regular
    Availability.
-   [ ] Complete any remaining broader global schedule creation
    edge-case tests against representative live records.

### 6.7 Professional module testing

-   [ ] Test profile creation and editing.
-   [ ] Test profile approval/rejection and required rejection reason.
-   [ ] Test activation/deactivation and required deactivation reason.
-   [ ] Test allowed and denied actions across relevant roles.
-   [x] Test professional image signature validation, including valid
    formats and rejection of renamed or MIME-mismatched files.
-   [x] Test healthcare service image signature validation, including
    rejection of renamed or MIME-mismatched files.
-   [ ] Test profile image replacement, cancellation, preservation of
    the existing image and cleanup after failed profile updates.
-   [ ] Test credential creation/editing and verified-credential reset.
-   [ ] Test verification outcomes and independent-review restrictions.
-   [x] Test credential document upload and supporting-document flow
    with a newly approved and activated professional.
-   [x] Test private credential document retrieval, file-size/signature
    validation, inline viewing and download.
-   [ ] Test remaining document versioning, review and
    independent-review scenarios.
-   [x] Test professional-service assignment creation and persistence.
-   [x] Test multiple services per professional.
-   [x] Test assignment appointment-mode configuration and editing.
-   [x] Test assignment activation/deactivation and required reason.
-   [x] Test assignment permissions for Super Admin, Admin and
    Appointment Manager.
-   [x] Test eligibility calculations, credential matching and
    eligibility restoration after correcting mismatches and re-verifying
    credentials.
-   [ ] Test automatic client-side refresh after credential mutations
    (deferred).
-   [ ] Test eligibility integration with location assignments and
    appointment availability when those workflows are implemented.
-   [x] Test location assignment and location-specific availability
    conflict rules at the application level.
-   [x] Test Availability permissions for Super Admin, Admin,
    Appointment Manager and Content Manager.
-   [x] Test global and location-specific schedules, global-only modes,
    cross-location/cross-mode overlaps, adjacent periods, effective-date
    overlaps and activation/deactivation prerequisites.
-   [ ] Directly test PostgreSQL rejection of overlapping writes and
    acceptance of adjacent writes using rollback-safe transactions.
-   [x] Test availability exception create, view, edit and cancel
    workflows.
-   [ ] Test remaining exception edge cases, responsive behaviour and
    accessibility.

**Audit status:** The Healthcare Professionals folder has been reviewed.
Profile creation, listing, detail viewing, profile review, operational
status management, credential/document workflows, professional-service
assignments, profile editing and core professional eligibility
evaluation are implemented. Profile editing includes image replacement
and audit logging. Server-side professional image signature validation
and private credential-document size/signature validation are
implemented and tested. Healthcare Locations and Professional Location
Assignments are implemented and functionally tested. The Availability
listing, global and location-specific schedule creation, editing and
activation/deactivation workflows are implemented. Application-level
tests cover location/mode-independent overlap rules, effective dates,
adjacent periods, assignment/location prerequisites and role
permissions. A PostgreSQL exclusion constraint has been deployed to Neon
and its definition verified; direct database behaviour tests remain
outstanding. Availability exception creation and viewing are implemented
and tested. The Availability Exceptions create, view, edit and cancel
workflows are implemented and functionally tested. Editing includes
pre-population, successful persistence after reopening, validation,
scope-selection behaviour and audit logging. Cancellation is deployed to
Neon and functionally tested, including database status changes, audit
logging, cancellation metadata, cancelled-tab visibility and action
restrictions. Remaining work is limited to broader exception date/time
and scope edge cases, role/permission coverage, validation against
availability schedules, future appointment-slot integration,
responsive/accessibility checks and broader regular-schedule edge-case
testing. Automatic client-side refresh of eligibility after credential
changes is a deferred UX improvement.

------------------------------------------------------------------------

## 7. Healthcare Services

### 7.1 Service categories

**Implemented**

-   [x] Create and list healthcare service categories.
-   [x] Search, filter and paginate category lists.
-   [x] Edit category name, description and display order.
-   [x] Activate and deactivate categories.
-   [x] Exclude inactive categories from new service creation.
-   [x] Prevent deactivation when active services exist.
-   [x] Preserve services when categories are deactivated.
-   [x] Audit category creation, updates and status changes.
-   [x] Enforce permissions in category data functions and server
    actions.
-   [x] Correct helper text in `create-service-category-form.tsx`.

**Outstanding testing**

-   [ ] Test category creation, editing and status changes across
    permitted roles.
-   [x] Test active-service restriction on category deactivation.
-   [ ] Test inactive-category behaviour in service creation and
    public-facing queries.
-   [ ] Verify permission-based visibility of category actions.
-   [ ] Test modal keyboard accessibility, Escape, focus handling and
    focus restoration.

### 7.2 Individual healthcare services

**Implemented**

-   [x] Create services under active categories.
-   [x] Capture service name, descriptions and slug.
-   [x] Capture default duration and buffer.
-   [x] Capture supported appointment modes.
-   [x] Capture pricing type and NGN currency.
-   [x] Capture optional pre-appointment instructions and display order.
-   [x] Create services inactive, not accepting appointments and with
    PENDING_REVIEW eligibility by default.
-   [x] Handle duplicate slug conflicts.
-   [x] List services from the database.
-   [x] Search and filter by status and eligibility.
-   [x] Paginate service lists.
-   [x] Display category, duration, pricing, eligibility and operational
    status.
-   [x] Approve or reject service eligibility; rejection requires a
    reason.
-   [x] Record reviewer, review time and rejection reason.
-   [x] Keep eligibility approval separate from activation and
    appointment acceptance.
-   [x] Preserve activation/acceptance settings during eligibility
    review.
-   [x] Enforce server-side permissions for creation, listing and
    eligibility review.
-   [x] Edit existing healthcare services.
-   [x] Activate and deactivate individual services.
-   [x] Enable and disable appointment acceptance.
-   [x] Update pricing type and amount after creation through the
    existing edit form/action.
-   [x] Update supported appointment modes after creation through the
    existing edit form/action.
-   [x] Upload healthcare service images to Cloudflare R2.
-   [x] Store uploaded service image keys in the existing
    `HealthcareService.image` field.
-   [x] Confirm successful service image uploads and R2 storage.
-   [x] Add images to all five provisional healthcare services.
-   [x] Configure optional service credential requirement groups
    directly during service creation.
-   [x] Support multiple credential requirement groups during service
    creation.
-   [x] Support ALL_OF and ANY_OF matching rules during service
    creation.
-   [x] Add individual credential requirements to groups during service
    creation.
-   [x] Capture credential type, credential name and optional issuing
    organisation.
-   [x] Save the service and its credential requirement groups and
    credentials in the same Prisma transaction.
-   [x] Enforce the separate `services.manageRequirements` permission
    when credential requirements are supplied.
-   [x] Allow service creation without credential requirements where the
    administrator does not have permission to manage them.
-   [x] Keep credential requirement management available as a separate
    section on the individual service edit page.

### 7.3 Service pricing and appointment modes

**Existing implementation**

-   Creation form: `create-healthcare-service-form.tsx`.
-   Editing form: `edit-healthcare-service-form.tsx`.
-   Update action: `update-healthcare-service.ts`.
-   Pricing types: FIXED_PRICE, STARTING_PRICE, PRICE_ON_REQUEST and
    NO_PRICE_DISPLAY.
-   Fixed Price and Starting Price require an amount.
-   Price on Request and Do Not Display Pricing save without an amount.
-   Currency is currently NGN.
-   Supported appointment modes: IN_PERSON, HOME_VISIT and VIRTUAL.
-   Server action validates pricing types and appointment modes, updates
    the service and appointment-mode records transactionally, and
    records previous/new values in the audit log.
-   Fixed/starting prices must be positive and support up to two decimal
    places.
-   Zero-price validation rejects amounts less than or equal to zero.

**Completed tests**

-   [x] Test changing between all four pricing types.
-   [x] Test valid fixed and starting prices.
-   [x] Test rejection of zero, negative and invalid price values.
-   [x] Test that switching to Price on Request or Do Not Display
    Pricing clears the amount.
-   [x] Test adding and removing appointment modes.
-   [x] Test invalid and duplicate appointment-mode submissions at the
    server.
-   [x] Verify audit history records previous and new pricing/mode
    values.
-   [ ] Verify existing appointment snapshots are not modified by
    service updates once appointment workflows exist.

### 7.4 Service activation and appointment acceptance safeguards

**Implemented**

-   [x] Activation requires approved service eligibility and an active
    category.
-   [x] Appointment acceptance can only be enabled for an active,
    approved service under an active category.
-   [x] Appointment acceptance can be disabled independently of
    service/category status.
-   [x] Activation/reactivation does not automatically enable
    appointment acceptance.
-   [x] Deactivating a service automatically disables appointment
    acceptance.
-   [x] Service activation/deactivation uses the existing
    `services.deactivate` permission.
-   [x] Appointment acceptance uses the dedicated
    `services.manageAppointmentAcceptance` permission.
-   [x] Super Admin and Admin can manage activation/deactivation and
    appointment acceptance.
-   [x] Appointment Manager and Content Manager cannot manage these
    actions.
-   [x] Server-side permission checks protect the actions.
-   [x] Activation/deactivation and appointment acceptance changes are
    audited.
-   [x] Duplicate appointment acceptance updates do not create
    unnecessary updates or duplicate audit entries.
-   [x] Service records and relationships are preserved during
    deactivation.

### 7.5 Remaining service workflows

-   [x] Professional-to-service assignment management.
-   [x] Configure professional appointment modes for each service
    assignment.
-   [x] Manage credential requirement groups using ALL_OF and ANY_OF
    matching.
-   [x] Manage individual credential requirements within those groups.
-   [x] Implement healthcare service image upload using Cloudflare R2.
-   [x] Store service image keys in the existing
    `HealthcareService.image` field.
-   [x] Confirm successful image uploads and R2 storage.
-   [x] Add images to all five provisional healthcare services.
-   [x] Configure optional credential requirement groups and credentials
    during service creation.
-   [x] Save service creation and nested credential requirements
    transactionally.
-   [x] Apply separate `services.manageRequirements` permission checks
    to credential requirement management.
-   [x] Add server-side JPEG, PNG and WebP signature validation to the
    healthcare service image upload endpoint.
-   [x] Test invalid signatures and confirm rejected files are not
    uploaded to R2.
-   [ ] Test service image replacement and cleanup, including failure
    handling.
-   [x] Ensure eligibility evaluation uses the current service
    credential requirement groups when professional details are fetched
    and when a new assignment is created.
-   [ ] Prevent in-person booking until a verified healthcare location
    is configured.
-   [ ] Flag affected existing appointments when operational service
    settings change; do not silently alter or cancel them.
-   [ ] Preserve historical appointment service snapshots.

### 7.6 Service testing

-   [ ] Test service creation validation and duplicate slug handling.
-   [ ] Test eligibility approval/rejection and rejection reasons.
-   [ ] Test that approval does not activate a service or enable
    appointment acceptance.
-   [x] Test service editing and general validation.
-   [x] Test activation/deactivation safeguards.
-   [x] Test appointment acceptance prerequisites.
-   [x] Test independent disabling of appointment acceptance.
-   [x] Test automatic disabling of appointment acceptance on service
    deactivation.
-   [x] Test that reactivation does not enable appointment acceptance.
-   [x] Test role permissions and server-side denial of unauthorised
    updates.
-   [x] Test appointment acceptance audit logging.
-   [x] Test duplicate appointment acceptance updates.
-   [x] Test category/service activation interactions.
-   [x] Complete targeted pricing and appointment-mode tests.
-   [x] Test professional assignments and appointment-mode
    configuration.
-   [x] Test creation of credential requirement groups.
-   [x] Test adding individual credentials to requirement groups.
-   [x] Test editing existing credential requirement groups.
-   [x] Test editing existing individual credentials.
-   [x] Verify saved groups and credentials are retrieved and displayed
    under the correct healthcare service.
-   [x] Run TypeScript checks after integrating credential requirements
    into service creation.
-   [ ] Test service creation with and without credential requirements
    across relevant permission levels.
-   [ ] Test deletion of individual credentials and requirement groups.
-   [x] Confirm eligibility evaluation reads the current saved service
    credential requirements.
-   [x] Test credential mismatch detection and restoration after
    correcting the credential and re-verifying it.
-   [x] Test service image upload and confirm successful R2 storage.
-   [x] Test server-side service image signature validation, including
    rejection of renamed and MIME-mismatched files.
-   [x] Upload and verify images for all five provisional healthcare
    services.
-   [ ] Test image replacement and cleanup.
-   [ ] Test upload and database failure handling.
-   [ ] Test historical snapshot behaviour after appointment workflows
    exist.
-   [ ] Test responsive behaviour and accessibility.

### 7.7 Important service workflow distinction

Appointment acceptance controls whether a service is open to appointment
requests. It does not mean the public appointment request, review,
proposal, patient response or confirmation workflow has been
implemented. Those remain part of the Appointments module.

### 7.8 Admin navigation access

-   [x] Healthcare Services navigation item is visible only to Super
    Admin and Admin.
-   [x] Content Manager does not see the item in the sidebar.
-   [x] Direct access to `/admin/services` by Content Manager returns
    404.
-   [x] Page-level permission protection remains in place; sidebar
    visibility is not the security boundary.

**File:** `app/admin/(portal)/components/admin-sidebar.tsx`

### 7.9 Service development data

Five provisional records were created for development/testing:

1.  Physician Consultation --- Diabetes Care.
2.  Home-care Nursing --- Geriatric Care.
3.  Personalised Dietary Plan --- Diabetes Care.
4.  Physiotherapy --- Geriatric Care.
5.  Diabetes Risk Assessment --- Diabetes Care.

All five provisional services now have images uploaded to Cloudflare R2.
These are test settings, not approved operational commitments. ZAHI must
approve the final service catalogue, prices and operational settings
before production.

------------------------------------------------------------------------

## 8. Modules Not Started

Do not begin these until the current priority modules and dependencies
are sufficiently complete.

-   [ ] Enquiries
-   [ ] Health Resources
-   [ ] Training
-   [ ] CMS / Content Management
-   [ ] Media Library
-   [ ] Navigation and footer management
-   [ ] Public website operational forms/integrations
-   [ ] Notifications and background jobs (email/outbox infrastructure,
    worker orchestration and tested cron API route implemented;
    scheduled invocation, operational monitoring and appointment-specific
    workflows remain outstanding)
-   [ ] Operational reports beyond the dashboard overview

------------------------------------------------------------------------

## 9. Project-wide Testing and Production Readiness

### Development and database

-   [ ] Run `npx tsc --noEmit` after relevant changes.
-   [x] `npm run lint` passed with 0 errors and 0 warnings; rechecked 10
    December 2026.
-   [ ] Complete a production build.
-   [ ] Review and test migrations against a fresh development database.
-   [ ] Verify Prisma schema and generated client remain in sync.
-   [ ] Test database constraints and transaction behaviour.
-   [x] Confirm that the service credential requirement creation
    workflow uses the existing Prisma schema without requiring a
    migration.

### Security and permissions

-   [ ] Test authentication and allowed/denied role actions.
-   [ ] Test public endpoints for validation, Turnstile, rate limits,
    idempotency and duplicate submissions before launch.
-   [x] Add server-side signature validation to professional and service
    image upload endpoints.
-   [x] Add size and signature integrity validation to private
    credential document retrieval.
-   [x] Test valid image uploads and rejection of invalid image
    signatures/MIME mismatches.
-   [x] Test credential document viewing and downloading.
-   [ ] Complete broader private file access tests for authorised and
    unauthorised roles.
-   [ ] Review audit-log coverage for sensitive administrative actions.
-   [ ] Review administrative account security and MFA.

### Operational reliability

-   [ ] Test concurrency for double booking and capacity/locking rules.
-   [ ] Test notification success, failure, retries and idempotency.
-   [ ] Test background-job recovery.
-   [ ] Test backup restoration.
-   [ ] Configure monitoring and error reporting.

### User experience and release readiness

-   [ ] Complete responsive checks.
-   [ ] Complete WCAG 2.2 AA accessibility checks.
-   [ ] Complete end-to-end acceptance testing.
-   [ ] Ensure fictional data and test credentials are not present in
    production.

### Production approval dependencies

-   [ ] ZAHI approves the bookable service catalogue and descriptions.
-   [ ] ZAHI approves service prices and pricing display.
-   [ ] ZAHI verifies operational locations and appointment modes.
-   [ ] ZAHI verifies professional credentials and operational
    eligibility.
-   [ ] ZAHI approves clinical/pre-appointment instructions.
-   [ ] ZAHI approves legal/privacy wording and data-retention schedule.
-   [ ] Configure production email, object storage, background jobs and
    monitoring.
-   [ ] Enforce MFA and administrative account security.
-   [ ] Test backup restoration and recovery.
-   [ ] Complete security, accessibility and end-to-end acceptance
    testing.

------------------------------------------------------------------------

## 10. Current Implementation Order

**Tracker update: 24 December 2026.** The Appointments module has a
database-backed listing, administrator-created requests, individual
details, editing, cancellation, the REQUESTED-to-UNDER_REVIEW review
action and professional assignment for UNDER_REVIEW appointments.
Professional assignment uses the existing eligibility rules and checks
service, mode and location compatibility; it does not reserve a slot.
The appointment availability evaluator is implemented as a server-side
pre-check. Its utility suite has 12 unit tests, and its Neon `testing`
branch integration suite now has 22 passing tests covering eligibility,
modes, location validation and availability exception scopes. Vitest
uses `.env.test` safeguards and a dedicated Neon `testing` branch
created from `development`. TypeScript and lint checks passed after the
evaluator refactor. Further integration coverage for regular
availability boundaries, buffer boundaries and reservation conflicts
remains outstanding. Proposal creation, temporary reservation creation and secure response
token/notification creation are now implemented and covered by 9
passing integration tests. Patient response, confirmation,
rescheduling, reminders and follow-up work remain outstanding. Direct
database behaviour tests for the availability exclusion constraint also
remain outstanding.

### Completed: Service Pricing and Appointment Modes

-   [x] Test all pricing types and positive-price validation.
-   [x] Test appointment-mode additions and removals.
-   [x] Verify audit history for pricing and mode changes.
-   [ ] Verify historical appointment snapshots once appointment
    workflows exist.

### Completed: Healthcare Professionals --- Professional-Service Assignments

-   [x] Inspect existing Prisma models and professional/service
    workflows.
-   [x] Implement assignment management and appointment-mode
    configuration.
-   [x] Add permission checks and audit logging.
-   [x] Support multiple service assignments per professional.
-   [x] Implement activation/deactivation with reason validation.
-   [x] Test assignment creation, persistence, mode editing, activation
    and deactivation.
-   [x] Verify Appointment Manager read-only access.
-   [x] Run TypeScript and lint checks.

### Completed: Healthcare Services --- Credential Requirement Management

-   [x] Implement ALL_OF and ANY_OF requirement groups and individual
    credential requirements.
-   [x] Add appropriate permission checks and audit logging.
-   [x] Implement creation and editing of requirement groups and
    individual credentials.
-   [x] Verify saved groups and credentials are retrieved and displayed
    under the correct healthcare service.
-   [x] Add optional credential requirement configuration to the Create
    Healthcare Service form.
-   [x] Save the service and its credential requirements in one Prisma
    transaction.
-   [x] Reuse the existing Prisma schema; no migration required.
-   [ ] Test service creation with and without credential requirements
    across relevant permission levels.
-   [ ] Test deletion of individual credentials and requirement groups.
-   [ ] Connect requirement changes to professional eligibility
    recalculation and test outcomes.

### Completed: Healthcare Services --- Image Upload

-   [x] Implement service image upload using Cloudflare R2.
-   [x] Store uploaded image keys in `HealthcareService.image`.
-   [x] Confirm successful uploads and image storage in R2.
-   [x] Upload images for all five provisional healthcare services.
-   [ ] Test image replacement, cleanup and failure handling.

### Completed: Healthcare Professionals --- Profile Editing

-   [x] Implement editing of existing professional profiles.
-   [x] Add profile-update and separate image-upload permission checks.
-   [x] Add audit logging for profile updates.
-   [x] Support profile image replacement through Cloudflare R2.
-   [x] Preserve the existing image when no replacement is selected.
-   [x] Add image preview and cancellation before saving.
-   [x] Handle old and newly uploaded image cleanup around profile
    update failures.
-   [x] Test profile editing and image replacement.
-   [x] Add server-side JPEG, PNG and WebP signature validation.
-   [x] Test invalid signatures and rejected uploads.
-   [ ] Complete broader permission and image failure-handling tests.

### Completed: File Integrity Validation --- Image Uploads and Credential Retrieval

-   [x] Add server-side image signature validation to professional and
    healthcare service image uploads.
-   [x] Test valid images and reject renamed or MIME-mismatched files.
-   [x] Confirm rejected image files are not uploaded to R2.
-   [x] Validate retrieved private credential document size and
    PDF/JPEG/PNG signatures.
-   [x] Preserve authentication, permission checks, inline viewing and
    download behaviour.
-   [x] Test credential document retrieval and supporting-document flow.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.
-   [x] Commit and push the completed changes.

### Completed: Healthcare Professionals --- Professional Eligibility

-   [x] Implement dynamic eligibility calculation per
    professional-service assignment.
-   [x] Evaluate professional profile, service, category, credentials,
    verification/date validity and appointment modes.
-   [x] Keep assignment administrative status separate from eligibility.
-   [x] Enforce eligibility checks server-side when creating
    assignments.
-   [x] Display eligibility results for existing assignments.
-   [x] Test eligible/ineligible outcomes and restoration after
    correcting credential mismatches and re-verifying credentials.

### Completed: Healthcare Professionals --- Global Availability Management

-   [x] Implement the database-backed Availability listing, filters,
    status tabs and pagination.
-   [x] Implement global schedule creation and server-side validation.
-   [x] Prevent overlapping active global schedules in the same
    professional/day/mode scope.
-   [x] Add transactional audit logging and permission checks.
-   [x] Reuse the existing Prisma schema without a migration.
-   [x] Implement schedule editing and activation/deactivation.
-   [x] Apply overlap and effective-date validation to editing and
    reactivation.
-   [x] Functionally test editing, activation/deactivation, persistence
    and invalid time/date rejection.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.
-   [x] Commit and push editing and status-management changes.

### Completed: Healthcare Locations Management

-   [x] Inspect the existing `HealthcareLocation` Prisma model and reuse
    the existing schema without a migration.
-   [x] Implement database-backed location listing and creation.
-   [x] Implement location details and editing.
-   [x] Implement activation/deactivation while preserving location
    records and relationships.
-   [x] Add server-side permission checks and audit logging for location
    creation, updates and status changes.
-   [x] Verify Super Admin and Admin full management access.
-   [x] Verify Appointment Manager read-only access.
-   [x] Verify Content Manager has no access.
-   [x] Test creation, duplicate prevention, detail viewing, editing,
    persistence, activation/deactivation and duplicate-name rejection
    during editing.
-   [x] Correct validation error styling to use the ZAHI `danger` and
    `danger-muted` design tokens.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.

**Remaining location follow-up:** Broader invalid-field testing, direct
audit-log verification, dependency-aware deactivation review,
slug-change testing, address-format review, and responsive/accessibility
checks remain open. These do not block beginning Professional Location
Assignments.

### Completed: Healthcare Professionals --- Professional Location Assignments

-   [x] Review and reuse the existing `ProfessionalLocation` model and
    relationships.
-   [x] Complete assignment creation and duplicate prevention.
-   [x] Reactivate existing inactive assignments instead of creating
    duplicates.
-   [x] Implement activation/deactivation and required deactivation
    reasons.
-   [x] Enforce professional approval/operational status and active
    location prerequisites.
-   [x] Preserve assignment records and relationships on deactivation.
-   [x] Add server-side permissions and audit logging.
-   [x] Test creation, persistence, duplicate prevention, activation,
    deactivation, reactivation, role access and audit records.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.

### Completed: Healthcare Professionals --- Location-specific Availability

-   [x] Add global/location scope selection to availability creation and
    editing.
-   [x] Associate location-specific IN_PERSON schedules with active
    professional-location assignments and active healthcare locations.
-   [x] Keep HOME_VISIT and VIRTUAL schedules global-only.
-   [x] Preserve global schedule behaviour and existing location
    associations unless explicitly changed by an administrator.
-   [x] Display location information and inactive-association warnings
    in the availability list.
-   [x] Apply overlap validation across locations and appointment modes.
-   [x] Test global and location-specific creation/editing, invalid
    scope/mode combinations, overlaps, adjacent periods, effective dates
    and activation/deactivation prerequisites.
-   [x] Verify audit logging and role-based permissions.
-   [x] Align sidebar navigation visibility with actual permissions for
    Availability and professional-management routes.
-   [x] Verify Appointment Manager read-only access and Content Manager
    denial where applicable.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.
-   [x] Commit and push the Availability and role/permission changes.

### Completed: Database-level Professional Availability Overlap Protection

-   [x] Check for existing active conflicts; the pre-migration query
    returned no rows.
-   [x] Confirm PostgreSQL 18.7 and installed `btree_gist` 1.8
    extension.
-   [x] Add and deploy
    `20261220120000_prevent_professional_availability_overlaps`.
-   [x] Add the `professional_availabilities_no_overlap` GiST exclusion
    constraint for active schedules, comparing professional, weekday,
    time range and effective-date range.
-   [x] Preserve half-open time boundaries `[)` and inclusive date
    boundaries `[]`.
-   [x] Verify the constraint exists in Neon and inspect its definition.
-   [ ] Directly test constraint rejection/acceptance behaviour using
    rollback-safe transactions.

### Completed Workflows: Healthcare Professionals --- Availability Exceptions

**Completed**

-   [x] Implement availability exception creation and test the workflow.
-   [x] Implement availability exception listing/viewing and the
    individual exception detail route; test the viewing workflow.
-   [x] Add the exception edit route, edit-data retrieval functions and
    update server action; confirm the TypeScript audit-log input issue
    was fixed.
-   [x] Deploy migration
    `20261220143716_add_availability_exception_cancellation` to Neon.
-   [x] Implement soft cancellation for ACTIVE exceptions, including
    cancellation timestamp and administrator metadata.
-   [x] Add custom cancellation confirmation and feedback UI.
-   [x] Capture `AVAILABILITY_EXCEPTION_CANCELLED` in the same
    transaction as the cancellation update.
-   [x] Test cancellation, confirmation dismissal, cancelled-tab
    visibility, detail-page metadata and unavailable Edit/Cancel actions
    for cancelled records.
-   [x] Verify the database status changes to `CANCELLED` and the audit
    log is captured.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.
-   [x] Commit and push the cancellation workflow.

**Remaining verification and integration**

1.  Test exception date/time boundaries, inclusive multi-day periods and
    Africa/Lagos handling.
2.  Test exception scope validation and role-based permissions.
3.  Verify exception interactions with existing availability schedules.
4.  Integrate exception effects into appointment slot selection when
    appointment workflows are implemented.

**Remaining Availability Work**

-   [x] Complete and functionally test availability exception editing.
-   [ ] Test exception date/time boundaries and Africa/Lagos handling.
-   [ ] Test exception scope and professional/location validation.
-   [ ] Test exception permissions and role-based access.
-   [ ] Verify exception interactions with availability schedules.
-   [ ] Integrate exception effects into appointment slot selection when
    appointment workflows are implemented.
-   [ ] Directly test the PostgreSQL availability exclusion constraint
    with rollback-safe overlapping and adjacent schedule transactions.
-   [ ] Complete remaining broader schedule edge-case testing against
    representative live records.
-   [ ] Complete responsive and accessibility checks.

**Completed availability milestones:** Global and location-specific
schedule listing, creation, editing and activation/deactivation are
implemented. Application-level tests cover global/location scope,
IN_PERSON-only location schedules, global-only HOME_VISIT and VIRTUAL
schedules, cross-location/cross-mode overlaps, adjacent periods,
effective-date overlaps, inactive assignment/location safeguards, audit
logging and role permissions. The PostgreSQL exclusion constraint has
been deployed to Neon and its definition verified. Direct
database-behaviour tests remain outstanding. `npx tsc --noEmit` and
`npm run lint` passed after the application workflow and permission
changes.

### Next Appointment Implementation Order

1.  Extend `evaluateAppointmentAvailability` integration coverage on the
    isolated Neon `testing` branch for regular availability boundaries,
    buffer boundaries and HELD/CONFIRMED reservation conflicts.
2.  Address the evaluator review items recorded in section 4.5 before
    relying on it for proposal creation, especially duration/buffer
    snapshots, virtual appointments with a supplied location and
    reservation exclusion behaviour.
3.  Implement appointment proposals, temporary slot holds and secure
    patient response tokens. Create reservations transactionally and
    retain database-level double-booking protection.
4.  Implement patient acceptance/decline and confirmation, including
    expiry handling, late acceptance rechecks and atomic state changes.
5.  Implement rescheduling, reminders/notifications and follow-up tasks.
6.  Complete deferred cancellation integration tests once proposal,
    reservation and notification workflows can generate their records.
7.  Directly test the deployed availability exclusion constraint using
    rollback-safe integration tests on the testing branch.

The appointments list, administrator creation, details, editing and core
cancellation workflow are already implemented. Do not rebuild them.

------------------------------------------------------------------------

## 11. Important Current Handover Notes

-   Healthcare Services folder audit is complete. Do not repeat the full
    inventory audit.

-   Healthcare Professionals folder audit is complete.

-   Profile creation, listing, detail viewing, profile review,
    operational status management and credential/document workflows are
    implemented.

-   Professional-service assignment management is implemented and
    functionally tested.

-   One professional can have multiple services; each assignment has
    independent appointment-mode configuration.

-   Appointment modes on an assignment must be supported by its
    associated healthcare service.

-   Appointment Managers can view healthcare professionals and
    assignments but cannot manage assignments.

-   Content Managers do not have access to the Healthcare Professionals
    module.

-   Professional profile editing is implemented, including updates to
    supported profile fields.

-   Profile editing uses a separate update action and preserves profile
    review status, operational status, website visibility and existing
    relationships.

-   Profile updates are recorded in the audit log with previous and new
    values.

-   Profile image replacement is implemented through the existing
    Cloudflare R2 upload workflow.

-   The profile edit form supports image preview, cancellation of a
    selected replacement and preservation of the current image when no
    replacement is selected.

-   The profile image upload interface has been aligned visually with
    the credential document upload interface.

-   The previous profile image is deleted after a successful
    replacement; newly uploaded images are handled during failed profile
    updates.

-   Server-side JPEG, PNG and WebP signature validation for the
    professional image upload endpoint is implemented and tested.

-   Server-side JPEG, PNG and WebP signature validation for the
    healthcare service image upload endpoint is implemented and tested.

-   Private credential document retrieval verifies the stored file size
    and PDF/JPEG/PNG signature before returning the file; inline viewing
    and download were tested.

-   A further credential with supporting documents was uploaded for a
    newly approved and activated professional to confirm the flow.

-   Broader profile-editing permission and image failure-handling tests
    remain outstanding.

-   Core professional eligibility evaluation is implemented and
    functionally tested, including ALL_OF/ANY_OF credential
    requirements, credential matching, verification/date checks,
    assignment-mode checks and server-side assignment protection.

-   Availability is a separate operational concern from professional
    eligibility. Eligibility does not guarantee that a professional is
    available for a requested appointment slot.

-   Availability and professional-management navigation visibility has
    been aligned with role permissions. Super Admin and Admin have the
    applicable management access; Appointment Manager has read-only
    access where specified; Content Manager is denied access to
    restricted professional/availability management routes. Server-side
    checks remain the security boundary.

-   Availability supports both global schedules and location-specific
    IN_PERSON schedules. A null professional-location relationship
    represents a global schedule; location-specific schedules use an
    active professional-location assignment and active healthcare
    location when created.

-   The Availability listing is database-backed and includes status
    tabs, search, appointment-mode filtering and pagination.

-   The global schedule creation workflow accepts only approved and
    operationally active professionals, validates working hours and
    effective dates, prevents overlapping active global schedules for
    the same professional/day/mode where effective periods overlap, and
    records creation in the audit log within a transaction.

-   Availability schedule editing is implemented. The edit page loads
    the selected schedule and populates its existing values; successful
    updates persist and retain the schedule's current active/inactive
    status.

-   Availability activation/deactivation is implemented with
    status-change confirmation, server-side checks, overlap protection
    on reactivation and audit logging.

-   Functional tests confirmed schedule editing and persistence,
    activation/deactivation, rejection of invalid time ranges and
    effective-date ranges, and preservation of original database values
    after rejected updates.

-   `npx tsc --noEmit` and `npm run lint` passed after the editing
    workflow was completed.

-   The Availability implementation reuses the existing Prisma schema;
    no migration was required.

-   Healthcare Locations management is implemented and functionally
    tested: database-backed listing, creation, individual details,
    editing, activation/deactivation, server-side permissions and audit
    logging are in place.

-   Four fictional healthcare locations have been created for
    development testing. They must be replaced or verified against
    ZAHI's real operational locations before production.

-   Super Admin and Admin have full location-management access.
    Appointment Manager has read-only access. Content Manager has no
    access. These role permissions have been tested.

-   Location creation and editing reject duplicate names/slugs with a
    user-friendly error. Location edit changes persist after reload.

-   Location status is managed separately from descriptive, address and
    contact editing. Locations are deactivated rather than permanently
    deleted so historical records and relationships are preserved.

-   Broader invalid-field testing, direct audit-log verification,
    dependency-aware deactivation review, slug-change testing, address
    formatting, responsive behaviour and accessibility checks remain
    outstanding.

-   Professional Location Assignments are implemented and functionally
    tested, including duplicate prevention, reactivation, activation and
    deactivation, reason validation, prerequisite checks, audit logging
    and role permissions.

-   Location-specific Availability and the Availability Exception
    create/view/edit/cancel workflows are implemented and functionally
    tested. Remaining work is broader verification and later appointment
    scheduling integration.

-   Automatic client-side refresh of eligibility after credential
    mutations is a deferred UX improvement; the server-side assignment
    action independently rechecks current database records.

-   Service creation, editing, activation/deactivation and appointment
    acceptance are implemented.

-   Service pricing and appointment-mode updates already exist in the
    service edit form and server action. Do not build duplicate
    management features.

-   Targeted pricing and appointment-mode functional tests have passed.

-   Service credential requirement management is implemented.
    Administrators can create ALL_OF and ANY_OF requirement groups, add
    individual credentials, and edit existing groups and credentials.

-   Credential requirement configuration is available during both
    service creation and subsequent editing.

-   During service creation, credential requirement groups and their
    credentials are saved in the same Prisma transaction as the service.

-   Credential requirement management uses the separate
    `services.manageRequirements` permission. Service creation remains
    available to administrators who do not have that permission, without
    allowing them to configure requirements.

-   The existing Prisma schema supports the service creation
    integration; no migration was required.

-   TypeScript checks passed after integrating credential requirements
    into the Create Healthcare Service form.

-   Credential requirement groups and credentials have been verified to
    persist and display under their correct individual healthcare
    services.

-   Credential deletion testing remains outstanding.

-   Professional eligibility recalculation based on service credential
    requirement changes remains outstanding.

-   The credential requirement management section is presented as its
    own section on each individual healthcare service edit page, rather
    than being nested inside the main service information form.

-   The Create and Edit forms use the same service qualification and
    credential terminology.

-   Healthcare Service image upload is implemented using Cloudflare R2.

-   The existing `HealthcareService.image` field stores the uploaded
    image key.

-   Service image uploads have been tested successfully, and all five
    provisional healthcare services have images stored in R2.

-   Image replacement, cleanup and failure-handling tests remain
    outstanding.

-   Healthcare Service image upload is complete; do not repeat its
    implementation.

-   The professional and service image upload endpoints now validate
    actual JPEG, PNG and WebP file signatures; invalid renamed or
    MIME-mismatched files are rejected before R2 upload.

-   The private credential document retrieval endpoint now validates
    retrieved object size and PDF/JPEG/PNG signatures before returning
    documents.

-   The credential document upload/supporting-document flow was
    confirmed with a further credential for a newly approved and
    activated healthcare professional.

-   Healthcare Locations management is implemented and functionally
    tested. The existing `HealthcareLocation` Prisma model was reused
    without a migration. Listing, creation, individual details, editing,
    activation/deactivation, server-side permission checks and audit
    logging are implemented. Super Admin and Admin have full management
    access, Appointment Manager has read-only access, and Content
    Manager has no access. Four fictional development locations have
    been created. Broader validation, audit-log, dependency-aware
    deactivation, slug-change, responsive and accessibility checks
    remain outstanding.

-   Professional Location Assignments are implemented and functionally
    tested. Assignment creation, duplicate prevention, reactivation,
    activation/deactivation, reason validation, prerequisite checks,
    audit logging and role permissions are in place.

-   Location-specific Availability is implemented and functionally
    tested. IN_PERSON schedules can be linked to active professional-
    location assignments and active locations; HOME_VISIT and VIRTUAL
    remain global-only. Existing inactive associations are preserved
    unless an administrator explicitly changes scope/location.

-   Application-level overlap validation applies across all locations
    and appointment modes for the same professional and weekday, with
    effective-date windows respected and adjacent time periods allowed.

-   A PostgreSQL GiST exclusion constraint named
    `professional_availabilities_no_overlap` has been deployed to Neon.
    It protects active schedules across locations and modes. The
    constraint definition was verified directly in Neon. Direct
    rollback-safe behaviour tests of the constraint remain outstanding.

-   Availability Exceptions creation, viewing, editing and cancellation
    are implemented and functionally tested. Supported scopes are
    ORGANISATION, LOCATION and PROFESSIONAL. Supported types are
    ANNUAL_LEAVE, SICK_LEAVE, TRAINING, PERSONAL, ORGANISATION_CLOSURE
    and OTHER. The form supports all-day and timed periods, inclusive
    date ranges, optional notes and optional location selection for
    professional-specific exceptions.

-   Availability Exceptions editing is complete and functionally tested.
    The edit form is connected to `update-availability-exception.ts`,
    existing values are pre-populated, successful edits persist after
    reopening, validation and scope-selection behaviour were tested, and
    successful updates are recorded in the audit log. The user confirmed
    the edit workflow tests and final lint/TypeScript checks were
    completed.

-   The TypeScript issue in `update-availability-exception.ts` involving
    an unsupported `oldValues` property on the Prisma `AuditLog` create
    input was corrected.

-   Migration `20261220143716_add_availability_exception_cancellation`
    has been deployed to Neon. The cancellation action uses a soft
    cancellation for ACTIVE exceptions, records `cancelledAt` and
    `cancelledById`, and writes `AVAILABILITY_EXCEPTION_CANCELLED` in
    the same transaction.

-   Cancellation was functionally tested: dismissing the confirmation
    leaves the record unchanged; confirming changes the status to
    `CANCELLED`; the audit log is captured; the cancelled record remains
    visible in the Cancelled tab; the detail page displays cancellation
    metadata; and Edit/Cancel actions are unavailable for cancelled
    records. TypeScript and lint checks passed, and the code was pushed.

-   Current Availability Exceptions files:

    -   `app/admin/(portal)/availability-exceptions/actions/create-availability-exception.ts`
    -   `app/admin/(portal)/availability-exceptions/actions/update-availability-exception.ts`
    -   `app/admin/(portal)/availability-exceptions/components/availability-exception-form.tsx`
    -   `app/admin/(portal)/availability-exceptions/components/availability-exceptions-list.tsx`
    -   `app/admin/(portal)/availability-exceptions/data/get-availability-exception-by-id.ts`
    -   `app/admin/(portal)/availability-exceptions/data/get-availability-exception-edit-data.ts`
    -   `app/admin/(portal)/availability-exceptions/data/get-availability-exception-form-data.ts`
    -   `app/admin/(portal)/availability-exceptions/data/get-availability-exceptions.ts`
    -   `app/admin/(portal)/availability-exceptions/[id]/page.tsx`
    -   `app/admin/(portal)/availability-exceptions/[id]/edit/page.tsx`
    -   `app/admin/(portal)/availability-exceptions/new/page.tsx`
    -   `app/admin/(portal)/availability-exceptions/page.tsx`

-   Do not restart the Availability Exceptions module from scratch.
    Inspect the existing edit page, data functions, form and update
    action before making changes.

-   Availability Exceptions core workflows are complete. Proceed to
    Appointments, integrating eligibility, locations, regular
    availability and exceptions into professional selection.

-   The database-level availability constraint is implemented in
    migration
    `20261220120000_prevent_professional_availability_overlaps`. The
    first deployment attempt exposed a PostgreSQL immutability error;
    the failed attempt was correctly marked rolled back, the SQL was
    corrected to use timestamp ranges on a fixed reference date, and the
    migration subsequently deployed successfully. Intermittent Neon
    `P1001` connection errors occurred during retries, but the final
    deployment succeeded and the constraint was verified in Neon.

-   The pre-migration query checking existing active schedule conflicts
    returned no rows. No existing availability records were changed by
    the migration.

-   The exclusion constraint uses `[)` time ranges, allowing adjacent
    schedules, and `[]` effective-date ranges, treating both effective
    dates as inclusive. Null effective-date boundaries are unbounded.

-   Direct database insert/update behaviour tests for the exclusion
    constraint have not yet been run; do not describe them as completed.

-   Appointment acceptance is not the public appointment booking
    workflow.

-   The Appointments module is now database-backed. Administrator
    creation, listing/search/filters, details, editing of REQUESTED and
    UNDER_REVIEW requests, and core cancellation are implemented.

-   Appointment cancellation was functionally tested from both the
    details page and appointments table. The CANCELLED status,
    cancellation reason, status-history actor/timestamp/reason and
    `APPOINTMENT_CANCELLED` audit entry were verified.

-   Cancellation transaction logic also withdraws outstanding proposals,
    revokes unused response tokens, releases active reservations and
    cancels PENDING appointment notifications. Integration tests for
    these related records are deferred until proposal/hold/notification
    workflows are implemented.

-   Appointment review (REQUESTED to UNDER_REVIEW) and professional
    assignment for UNDER_REVIEW appointments are implemented. Do not
    rebuild these workflows or the completed listing, admin creation,
    details, editing or cancellation features.

-   Dashboard live-data coverage has not been audited.

-   Prisma schema models for assignments, appointment modes and
    credential requirements already exist. Their existence does not mean
    every related management workflow is implemented.

-   Do not make schema changes or migrations without first establishing
    that the existing schema cannot support the required feature.

-   Always inspect the current implementation before changing existing
    functionality.

-   Update this tracker after meaningful milestones, keeping completed
    work, pending work and the immediate next step accurate.

## 12. 23 December 2026 Handover --- Appointment Review, Assignment and Testing

### Completed since the 22 December tracker

**Appointment review**

-   The `start-appointment-review.ts` server action is implemented.
-   It moves eligible REQUESTED appointments to UNDER_REVIEW using a
    conditional update in a transaction.
-   It records appointment status history and an audit-log entry.
-   Starting review does not assign a professional, reserve a slot or
    create a proposal.

**Professional assignment**

-   The appointment professional-assignment workflow is implemented and
    functionally tested.
-   Assignment is restricted to UNDER_REVIEW appointments.
-   It uses the existing professional eligibility evaluator and checks
    service assignment, supported appointment modes and location
    assignment.
-   Assignment history and audit logging are recorded.
-   Reassignment requires a reason.
-   Assignment does not perform calendar availability checks and does
    not reserve or confirm an appointment.
-   Reassignment after a proposal is sent must later withdraw the old
    proposal, release its reservation and revoke its unused response
    token. Confirmed appointments must use rescheduling.

**Appointment availability evaluator**

-   Added
    `app/admin/(portal)/appointments/lib/evaluate-appointment-availability.ts`.
-   The evaluator checks professional/service state and eligibility,
    appointment mode, location assignment, active availability
    exceptions, regular availability and HELD/CONFIRMED reservation
    conflicts.
-   It applies the service buffer after the appointment and checks the
    complete reserved interval against availability and reservations.
-   It uses Africa/Lagos for local calendar interpretation.
-   It is a pre-check only. Proposal creation and reservation must still
    be transactional and protected by the deployed PostgreSQL exclusion
    constraint.
-   The evaluator's initial database-backed integration suite now passes
    22 tests against the isolated Neon `testing` branch (24 December
    2026). Coverage includes professional/service eligibility, mode
    compatibility, location validation and active/cancelled exception
    scopes. Regular availability boundary, buffer-boundary and
    reservation-conflict tests remain outstanding.

**Extracted availability utilities and unit tests**

-   Added
    `app/admin/(portal)/appointments/lib/appointment-availability-utils.ts`.
-   Added
    `app/admin/(portal)/appointments/lib/appointment-availability-utils.test.ts`.
-   The 12 utility tests cover interval validity, expected duration,
    buffer calculation without mutating the original date, Lagos
    conversion across UTC date boundaries, and availability-window
    boundaries.
-   Added `tests/setup.test.ts` as a basic Vitest smoke test.
-   Latest `npm test` result: 2 files passed, 13 tests passed.

**Vitest and isolated database test setup**

-   Installed Vitest `4.1.12`.
-   Added scripts:
    -   `npm test` --- `vitest run`
    -   `npm run test:watch` --- `vitest`
-   Added root `vitest.config.ts`, retaining the `@/` alias and Node
    environment.
-   Vitest explicitly loads `.env.test` and checks:
    -   `DATABASE_BRANCH=testing`
    -   both `DATABASE_URL` and `DIRECT_URL` are present;
    -   `DATABASE_URL` is pooled and `DIRECT_URL` is direct;
    -   both connection strings point to the same Neon endpoint.
-   Created a Neon branch named `testing`, with `development` as its
    parent.
-   `.env.test` contains only the testing branch credentials. The actual
    connection strings must never be committed or pasted into chat.
-   The existing `.gitignore` rule `.env*` already protects `.env.test`;
    no `.gitignore` change was required.
-   Latest `npx tsc --noEmit` and `npm run lint` both completed
    successfully after the evaluator refactor.

### Current immediate next step

Extend the appointment availability evaluator integration suite against
the isolated Neon `testing` branch. The initial 22-test suite now
passes. Next cover regular availability boundaries, buffer boundaries
and HELD/CONFIRMED reservation conflicts. Continue using the reusable
fixture and safe cleanup approach; never run destructive test setup
against `development` or `production`.

### Current known review items before proposal scheduling

-   Decide whether scheduling uses appointment duration and buffer
    snapshots or current service values.
-   Review location assignment checks for virtual appointments when a
    location is supplied.
-   Review the reservation query's appointment exclusion behaviour;
    excluding an appointment should not accidentally exclude unrelated
    reservations associated with it.
-   Preserve transactional reservation creation and the PostgreSQL
    exclusion constraint as the final double-booking protection.
-   Ensure expired HELD reservations are explicitly changed to EXPIRED
    before treating their slot as available.

------------------------------------------------------------------------

## 13. 24 December 2026 Handover --- Availability Evaluator Integration Tests

### Completed

-   Added reusable test fixture:
    `tests/appointments/fixtures/appointment-availability.ts`.
-   Added database-backed evaluator integration suite:
    `tests/appointments/availability/evaluate-appointment-availability.integration.test.ts`.
-   The fixture creates isolated user, service category, professional,
    healthcare service, professional-service assignment and regular
    availability records in the Neon `testing` branch. It removes
    dependent records in cleanup.
-   The integration suite verifies:
    -   Valid appointment availability.
    -   Invalid appointment interval and incorrect service duration.
    -   Missing, unapproved and operationally inactive professionals.
    -   Missing, inactive and unapproved services.
    -   Missing and inactive professional-service assignments.
    -   Unsupported service and assignment appointment modes.
    -   IN_PERSON location requirement.
    -   Missing, inactive and unassigned professional-location/location
        combinations.
    -   Active organisation-wide, location-wide, professional-wide and
        professional-and-location exceptions.
    -   Location-scoped exceptions do not block appointments outside the
        selected location.
    -   Cancelled exceptions do not block appointment availability.
-   The cancelled-exception test creates an ACTIVE exception and then
    updates it to CANCELLED with `cancelledAt` and `cancelledById`. This
    follows the database
    `availability_exceptions_cancellation_state_check` constraint rather
    than inserting an invalid cancelled record directly.
-   Final command:
    `npx vitest run tests/appointments/availability/evaluate-appointment-availability.integration.test.ts`
-   Added eight regular availability integration tests, bringing the
    suite from 22 to 30 tests. Coverage now includes appointments
    starting before the schedule window, appointment-plus-buffer
    boundary handling, exact schedule-end boundary acceptance, weekday
    matching, and inclusive `effectiveFrom` / `effectiveUntil` dates.
-   Schedule mutations in these tests are restored in `finally` blocks
    so the shared fixture availability is not left modified.
-   Confirmed result: **1 test file passed; 30 tests passed; 0 failed**
    (24 December 2026).

### Remaining evaluator test coverage

-   [x] Test overlapping HELD and CONFIRMED reservations.
-   [x] Test reservation exclusion parameters and appointment
    exclusions.
-   [x] Test expired HELD reservations (they continue to block until
    their status is explicitly changed to EXPIRED).
-   [x] Test EXPIRED and RELEASED reservations (they do not block).
-   [x] Test non-overlapping and exactly adjacent reservation intervals.
-   [x] Complete the 39-test evaluator integration suite with no
    failures.
-   [ ] Review remaining scheduling decisions and transactional
    reservation design before implementing proposal/hold creation.

### Immediate next step

The evaluator integration suite is now complete at 39 passing tests.
Review the remaining scheduling decisions and transactional reservation
creation design before beginning proposal/hold creation. Then manually
exercise appointment creation from the admin dashboard as planned.

## 14. 24 December 2026 Handover --- Availability Evaluator Test Suite Complete

### Completed

-   Completed the expanded database-backed integration suite for
    `evaluate-appointment-availability.ts` against the isolated Neon
    `testing` branch.
-   Final command:
    `npx vitest run tests/appointments/availability/evaluate-appointment-availability.integration.test.ts`
-   Final result: **1 test file passed; 39 tests passed; 0 failed**.
    Runtime: 72.21 seconds (24 December 2026).
-   The final 39 tests cover the existing professional, service,
    assignment, appointment-mode, location and availability-exception
    validations; regular availability weekday/effective-date boundaries;
    appointment duration and buffer boundaries; and reservation conflict
    behaviour.
-   Reservation-specific coverage includes:
    -   Overlapping HELD reservations block availability.
    -   Overlapping CONFIRMED reservations block availability.
    -   A HELD reservation remains blocking when `expiresAt` is in the
        past; the proposal workflow must explicitly transition it to
        EXPIRED.
    -   EXPIRED and RELEASED reservations do not block availability.
    -   Non-overlapping and exactly adjacent reservations are permitted.
    -   `appointmentId` and `excludeReservationId` exclusions work as
        tested.
-   Corrected the reservation test helper so each temporary
    reservation's appointment interval matches its reserved interval and
    satisfies the database buffer-range constraint.
-   Added marker-based cleanup for temporary reservation-test
    appointments and reservations before shared fixture cleanup. Run
    this suite only against the isolated `.env.test` / Neon `testing`
    database.

### Remaining work before proposal/hold workflow

-   [ ] Decide whether appointment duration and buffer values should be
    snapshotted at scheduling time or read from current service
    settings.
-   [ ] Confirm the intended rule for virtual appointments that include
    a location, including whether professional-location assignment is
    required in that case.
-   [ ] Design and implement transactional reservation creation,
    preserving the PostgreSQL exclusion constraint as final
    double-booking protection.
-   [ ] Implement the proposal/hold lifecycle, including explicit expiry
    of HELD reservations and the configured patient response window.
-   [ ] Implement minimum notice and maximum booking-window rules if
    these remain part of the scheduling requirements.
-   [ ] After the evaluator suite is complete, manually test appointment
    creation through the admin dashboard before moving to the next
    module.

### Immediate next step

Review the remaining scheduling decisions and transactional reservation
creation design, then proceed with the planned admin-dashboard
appointment creation test. Do not treat the evaluator's passing
pre-check as a replacement for transactional reservation protection.

------------------------------------------------------------------------

## 15. 24 December 2026 Handover --- Foundational Notification Infrastructure

### Completed since the previous committed Availability Exceptions work

**Email provider integration --- Resend**

-   [x] Install and integrate `resend` for server-side email delivery.
-   [x] Add the server-only Resend client in `lib/email/resend.ts`.
-   [x] Add the shared email sending function in
    `lib/email/send-email.ts`.
-   [x] Support recipient, subject, HTML body and optional plain-text
    body.
-   [x] Return a structured success/failure result from the email
    helper.
-   [x] Send a real test email successfully and verify receipt in Gmail.
-   [ ] Configure and verify a ZAHI-owned sending domain before
    production.
-   [ ] Replace the development sender `onboarding@resend.dev` with an
    approved production sender.
-   [ ] Configure and test production email authentication and
    deliverability (including SPF, DKIM and DMARC as applicable).

**Notification database and outbox foundation**

-   [x] Add the notification outbox and notification attempt models to
    the existing Prisma schema.
-   [x] Support EMAIL, SMS and WHATSAPP channel enum values; email is
    the channel currently implemented by the worker.
-   [x] Add notification types for appointment lifecycle events,
    training events and general notifications.
-   [x] Track outbox status, recipient details, template key, payload,
    idempotency key, schedule time, processing timestamps, provider
    result, cancellation metadata and last error.
-   [x] Track individual delivery attempts, attempt numbers, provider
    message IDs, timestamps and errors.
-   [x] Add a unique idempotency key and indexes supporting
    due-notification lookup, parent-record lookup and processing
    recovery.
-   [x] Add processing lease fields `processingStartedAt` and
    `processingToken`, with an index for stale-processing lookup.
-   [x] Deploy migration
    `20261224140332_add_notification_processing_fields` to the
    development Neon database.
-   [x] Run Prisma generation and verify `prisma migrate status` reports
    the development schema is up to date.
-   [ ] Review the complete notification schema and constraints against
    future SMS/WhatsApp provider requirements before implementing those
    channels.

**Email payload validation and retry policy**

-   [x] Add `lib/notifications/email-payload.ts` to validate the email
    payload before provider delivery.
-   [x] Reject invalid email payloads without calling the email
    provider.
-   [x] Add `lib/notifications/retry-policy.ts`.
-   [x] Configure retry delays of 1, 5, 15 and 60 minutes.
-   [x] Set the maximum notification attempt count to five.
-   [x] Test retry-delay calculation and payload validation.

**Atomic notification claiming**

-   [x] Add `lib/notifications/claim-notification.ts`.
-   [x] Claim one due PENDING EMAIL notification using a PostgreSQL CTE,
    `FOR UPDATE SKIP LOCKED` and an atomic `UPDATE ... RETURNING`.
-   [x] Set the notification to PROCESSING and assign a unique
    processing token and processing timestamp when claimed.
-   [x] Preserve concurrent-worker safety so workers do not claim the
    same locked notification.
-   [x] Add integration tests for eligible notifications,
    future-scheduled notifications and concurrent claiming.

**Notification processing**

-   [x] Add `lib/notifications/process-notification-outbox.ts`.
-   [x] Process one claimed email notification at a time.
-   [x] Validate recipient and payload before provider delivery.
-   [x] Create a delivery-attempt record before calling the provider.
-   [x] Record successful provider delivery and mark the attempt/outbox
    SENT.
-   [x] Schedule retries after temporary provider failures.
-   [x] Permanently fail notifications with invalid payloads or
    exhausted attempts.
-   [x] Use the processing token when recording completion so a worker
    that no longer owns the processing lease cannot overwrite a newer
    owner's result.
-   [x] Test successful delivery, temporary failure/retry and invalid
    payload handling.

**Stale notification recovery**

-   [x] Add `lib/notifications/recover-stale-notifications.ts`.
-   [x] Configure the stale-processing threshold to ten minutes.
-   [x] Recover stale PROCESSING notifications in bounded batches of no
    more than 20 per recovery run.
-   [x] Use row locking with `FOR UPDATE SKIP LOCKED` when selecting
    stale records.
-   [x] Reconcile an already-SENT latest attempt without sending the
    email again.
-   [x] Reuse a latest FAILED attempt when scheduling recovery rather
    than creating an unnecessary duplicate attempt.
-   [x] Record an interrupted outcome when a PROCESSING attempt has no
    completed provider result.
-   [x] Clear processing lease fields when recovery completes.
-   [x] Bound the recovery transaction with `maxWait: 10_000` and
    `timeout: 30_000` because the bounded batch performs multiple
    database operations.
-   [x] Test unfinished attempts, missing attempts, non-stale
    notifications, exhausted attempts, already-successful attempts,
    reuse of failed attempts and recovery batch limits.
-   [ ] Review the ambiguous-delivery case where a provider may have
    accepted an email before the worker crashed without recording SENT.
    Provider acceptance and database completion cannot currently be
    guaranteed as one exactly-once operation; duplicate delivery remains
    possible in that failure window.

**Notification worker orchestration**

-   [x] Add `lib/notifications/run-notification-worker.ts`.
-   [x] Run stale-notification recovery before processing new due
    notifications.
-   [x] Limit normal processing to 20 notifications per worker
    invocation.
-   [x] Add a two-minute worker time budget, checked between
    notifications.
-   [x] Return structured worker counts for recovered, requeued, sent,
    failed, retried and ownership-lost notifications, along with
    duration and stop reason.
-   [x] Add unit tests for worker orchestration, batch limits, time
    limits and result accounting.
-   [x] Add the notification cron API route at
    `app/api/cron/notifications/route.ts`.
-   [x] Add route-level tests at
    `tests/api/cron/notifications/route.test.ts`.
-   [x] Confirmed by the user on 25 December 2026 that the notification
    cron route tests passed. Exact test count and command were not
    supplied in this handover.
-   [ ] Review and verify the route's server-only secret authentication,
    request validation and unauthorised-request behaviour against the
    implementation and route tests; do not infer these details from the
    folder structure alone.
-   [ ] Configure a reliable scheduled invocation mechanism appropriate
    to the selected hosting plan.
-   [ ] Add operational logging, alerting and visibility for repeated
    failures, stale processing and queue backlog.
-   [ ] Verify deployment scheduling frequency and limits against the
    current hosting plan before choosing the production schedule.

### Testing environment and confirmed results

-   [x] Use the dedicated Neon `testing` branch through `.env.test`; do
    not run destructive test setup against development or production.
-   [x] Configure `vitest.config.ts` to validate
    `DATABASE_BRANCH=testing`, require both pooled `DATABASE_URL` and
    direct `DIRECT_URL`, and verify both URLs point to the same Neon
    endpoint.
-   [x] Keep `fileParallelism: false` because integration tests share
    records in the isolated testing database.
-   [x] Set the global Vitest `testTimeout` to 60 seconds to accommodate
    slower database-backed integration tests.
-   [x] Add notification unit and integration tests under
    `tests/notifications/`.
-   [x] Final confirmed command: `npx vitest run tests/notifications/`.
-   [x] Final confirmed result on 24 December 2026: **6 test files
    passed; 29 tests passed; 0 failed; 51.70 seconds total runtime.**
-   [x] The passing suite includes retry-policy, email-payload,
    notification claiming, outbox processing, stale recovery and worker
    orchestration tests.
-   [ ] Run `npx tsc --noEmit` and `npm run lint` again after the
    complete notification implementation changes if not already run
    after the latest worker/recovery edits.
-   [ ] Add tests for provider exceptions, provider timeouts, database
    completion failures and lease ownership loss.
-   [ ] Add tests for cancellation/rescheduling interactions with
    notifications and for duplicate idempotency keys.
-   [ ] Consider test-data isolation improvements so each
    claiming/processing integration test is not affected by unrelated
    eligible pending records in the shared testing database.

**Intermittent test observations**

-   The notification integration suite experienced intermittent
    Prisma/database failures during earlier full-suite runs. The two
    initially failing focused tests passed independently, and a
    subsequent complete run passed all 29 tests without changing the
    production claiming SQL or processor logic.
-   Neon latency/connectivity is a plausible explanation, but the cause
    has not been established. Do not record the issue as definitively
    caused by Neon or as a confirmed implementation defect.
-   The PostgreSQL driver emitted an SSL-mode compatibility warning for
    `prefer`, `require` and `verify-ca`. The current driver treats these
    as `verify-full`; review the sanitised connection-string parameters
    and future driver semantics before changing configuration. Do not
    weaken SSL verification to silence the warning.

### Important reliability reviews still outstanding

-   [ ] Review the ten-minute processing lease against the actual Resend
    request timeout and maximum expected delivery duration. A slow
    worker must not have its lease reclaimed while it is still
    legitimately sending.
-   [ ] Decide whether lease renewal/extension is needed for
    long-running provider requests.
-   [ ] Review cancellation races: appointment cancellation currently
    cancels PENDING appointment notifications, while already PROCESSING
    notifications are not forcibly stopped. Define and test the expected
    behaviour when cancellation occurs during an in-flight provider
    request.
-   [ ] Review provider request timeout and transient/permanent error
    classification.
-   [ ] Review the maximum-attempts branch to ensure every terminal
    outcome has the intended attempt-history record.
-   [ ] Review worker concurrency and recovery behaviour when multiple
    scheduled invocations overlap.
-   [ ] Add a dead-letter/operational review workflow for permanently
    FAILED notifications.
-   [ ] Decide whether Resend webhooks are needed for delivery, bounce
    and complaint status updates.
-   [ ] Add retention and privacy rules for notification payloads,
    recipient data and attempt history.
-   [ ] Add monitoring for queue age, pending count, retry count,
    permanently failed count, stale leases and provider errors.
-   [ ] Verify backup and recovery implications for notification outbox
    and attempt records.

### Appointment notification workflows --- not yet implemented

The foundational email/outbox infrastructure does not mean
appointment-specific notifications or reminders are complete.

-   [ ] Create notification records transactionally when appointment
    proposals are sent.
-   [ ] Send proposal communications with secure patient response links.
-   [ ] Notify patients of confirmation, cancellation and rescheduling
    where required.
-   [ ] Schedule appointment reminders 24 hours before confirmed
    appointments.
-   [ ] Use Africa/Lagos for reminder scheduling and UTC for stored
    timestamps.
-   [ ] Do not send reminders for cancelled appointments.
-   [ ] Cancel obsolete pending reminders and schedule replacements
    after rescheduling.
-   [ ] Handle appointments confirmed within 24 hours without creating
    stale reminders.
-   [ ] Track delivery attempts, retries and terminal failures for
    appointment communications.
-   [ ] Add integration tests for reminder scheduling, cancellation,
    rescheduling, idempotency and delivery failures.

### Current handover status

The notification cron API route is implemented at
`app/api/cron/notifications/route.ts`, with dedicated route-level tests
at `tests/api/cron/notifications/route.test.ts`. On 25 December 2026,
the user confirmed that these route tests were run and passed. The exact
test count and command were not included in this handover.

The route and its passing tests are complete. The route's detailed
authentication and response behaviour should be checked against its
source/tests if those details need to be documented. Scheduled invocation
configuration, operational monitoring and appointment-specific
notification workflows remain outstanding. Continue with patient
proposal responses, then revisit scheduling and operational monitoring.

**Do not mark the Notifications / Background Jobs module complete yet.**
The email provider, outbox, processing, retry, recovery, worker
orchestration and cron route are present; the foundational notification
suite has a previously confirmed 29-test pass. Scheduling, operational
monitoring and appointment-specific notification workflows remain
outstanding.

**Commit status:** No new notification-infrastructure commit hash or
commit message was supplied in this handover. Record the actual
Conventional Commit message/hash after the changes are committed; do not
infer or invent one.

------------------------------------------------------------------------

## 16. 25 December 2026 Handover --- Appointment Proposal Creation

### Completed

-   Implemented the administrator appointment proposal creation action.
-   Proposal creation creates a temporary slot reservation and a patient
    response token.
-   The raw response token is not stored as the database token value; its
    hash is stored for subsequent verification.
-   Proposal communication is created through the notification outbox.
-   The proposal creation workflow rejects:
    -   A second proposal for an appointment that already has a proposal.
    -   A requested slot that is already reserved.
    -   An appointment that is not in `UNDER_REVIEW`.
    -   An appointment without a contact email.
    -   An invalid proposed date.
    -   An appointment that does not exist.
    -   Unauthenticated requests.
    -   Administrators without appointment update permission.
-   Integration test file:
    `tests/appointments/proposals/create-appointment-proposal.integration.test.ts`.
-   Confirmed result: **9 tests passed; 0 failed**.
-   `npx tsc --noEmit` passed.
-   `npm run lint` passed.

### Remaining proposal and patient-response work

-   [ ] Verify the configured default 48-hour response window and
    administrator expiry override.
-   [ ] Implement patient acceptance and decline using the secure
    response-token link.
-   [ ] Validate token, expiry, proposal and appointment states before
    processing a response.
-   [ ] Recheck eligibility and slot availability at acceptance time.
-   [ ] Handle temporary reservation expiry/release and late responses.
-   [ ] Make acceptance/decline state changes atomic and concurrency-safe.
-   [ ] Confirm the appointment and reservation on acceptance.
-   [ ] Release the temporary reservation and return the appointment to
    `UNDER_REVIEW` on decline.
-   [ ] Consume/revoke response tokens after a response and prevent replay.
-   [ ] Add integration tests for acceptance, decline, expiry, invalid or
    reused tokens, reservation handling and concurrent responses.

### Immediate next step

Implement the patient proposal response workflow (acceptance and decline).
Inspect the existing proposal schema, proposal-creation action, response
token handling and patient-facing routes first. Reuse the current
notification outbox and reservation models; do not introduce schema
changes until the existing models have been assessed.

The notification cron API route and its route tests are implemented
and passing. What remains is configuring its scheduled invocation and
operational monitoring; revisit those after the patient response
workflow is implemented and tested.
