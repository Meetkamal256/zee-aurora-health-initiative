# ZAHI Implementation Tracker

**Project:** Zee Aurora Health Initiative (ZAHI)\
**Last updated:** 20 December 2026\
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
  
  ---------------------------------------------------------------------
  Module                             Status
  ---------------------------------- ----------------------------------
  Dashboard                          Overview UI implemented; live data
                                     integration not audited
  
  Appointments                       Initial UI implemented;
                                     operational workflows outstanding
  
  Healthcare Professionals           Profiles, credentials,
                                     professional-service assignments
                                     and eligibility evaluation
                                     implemented; global availability
                                     listing, schedule creation,
                                     editing and
                                     activation/deactivation
                                     implemented and functionally
                                     tested; professional locations,
                                     exceptions and broader
                                     availability testing outstanding
  
  Healthcare Services                Core category and service
                                     management implemented; credential
                                     requirement management, image
                                     upload and server-side image
                                     signature validation implemented;
                                     image replacement and cleanup
                                     testing outstanding
  
  Healthcare Locations               Database-backed listing, creation,
                                     individual details, editing and
                                     activation/deactivation implemented
                                     and functionally tested; role-based
                                     access verified

  Enquiries                          Not started
  
  Health Resources                   Not started
  
  Training                           Not started
  
  CMS / Content Management           Not started
  
  Media Library                      Not started
  
  Notifications / Background Jobs    Not started
  
  Operational Reports                Not started
  ---------------------------------------------------------------------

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

The appointments page and its filters, list, table and status tabs
exist. The page currently uses hardcoded demonstration data. The
operational appointment workflow has not been implemented.

### 4.1 Appointment request creation

-   [ ] Implement public website appointment requests.
-   [ ] Implement appointment creation by authorised administrators.
-   [ ] Support WEBSITE and ADMIN appointment sources.
-   [ ] Capture patient name and required phone number.
-   [ ] Capture optional email and patient message.
-   [ ] Capture service and preferred date/time/period.
-   [ ] Support booking on behalf of another person, including patient
    and representative details.
-   [ ] Record privacy acknowledgement, timestamp and policy version.
-   [ ] Keep marketing consent separate from required privacy
    acknowledgement.
-   [ ] Generate unique, non-reusable human-readable appointment
    references.
-   [ ] Implement server-side validation, Turnstile verification, rate
    limiting and duplicate-submission protection.

### 4.2 Appointment lifecycle and history

-   [ ] Implement valid server-side status transitions.
-   [ ] Support PENDING, UNDER_REVIEW, AWAITING_PATIENT_RESPONSE,
    CONFIRMED, CANCELLED, COMPLETED, NO_SHOW and VOIDED.
-   [ ] Implement append-only appointment history.
-   [ ] Record actor, previous/new values, reason and timestamp.
-   [ ] Preserve the distinction between CANCELLED and VOIDED.
-   [ ] Restrict voiding to authorised roles and require a reason.
-   [ ] Never delete appointment records.

### 4.3 Administrator workload and assignment

-   [ ] Track workload ownership separately from professional
    assignment.
-   [ ] Start website requests unassigned.
-   [ ] Implement authorised assignment and reassignment.
-   [ ] Record assignment history.
-   [ ] Identify outstanding appointments owned by deactivated
    administrators.
-   [ ] Require reassignment of their outstanding appointments.
-   [ ] Show unassigned requests, administrator workload and
    action-required appointments on the dashboard.

### 4.4 Professional selection and availability

-   [ ] Select professionals based on service eligibility, credentials,
    appointment mode, location and availability.
-   [ ] Prevent selection of ineligible professionals.
-   [ ] Check regular availability, confirmed bookings, active proposal
    holds, leave, exceptions and closures.
-   [ ] Support location- and appointment-mode-aware availability.
-   [ ] Prevent overlapping appointments across locations.
-   [ ] Implement database-level double-booking protection.
-   [ ] Implement minimum notice and maximum booking-window rules.
-   [ ] Support authorised overrides with reasons where permitted.

### 4.5 Appointment proposals and patient responses

-   [ ] Implement appointment proposals and temporary slot holds.
-   [ ] Set the default response window to 48 hours.
-   [ ] Allow authorised administrators to override the expiry.
-   [ ] Generate secure, single-use, expiring patient response tokens.
-   [ ] Store hashed tokens.
-   [ ] Invalidate tokens when proposals are replaced, withdrawn or
    appointments cancelled/voided.
-   [ ] Implement patient acceptance and decline.
-   [ ] Validate token, expiry, proposal state, appointment state,
    eligibility and slot availability before acceptance.
-   [ ] Make acceptance atomic to prevent double booking.
-   [ ] Return declined proposals to UNDER_REVIEW.

### 4.6 Rescheduling and cancellation

-   [ ] Implement staff-managed patient rescheduling requests.
-   [ ] Preserve the original confirmed slot until the replacement
    proposal is accepted.
-   [ ] Hold replacement slots while proposals are active.
-   [ ] Release replacement holds after proposal expiry or decline.
-   [ ] Implement cancellation with actor, timestamp and reason.
-   [ ] Invalidate outstanding proposals and tokens after cancellation.
-   [ ] Ensure cancellation leaves no active reminders.
-   [ ] Notify relevant patient contacts after applicable changes.

### 4.7 Scheduling and reminders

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

### 4.8 Appointment testing

-   [ ] Test public and admin appointment creation.
-   [ ] Test status transitions and history.
-   [ ] Test assignment and reassignment.
-   [ ] Test professional eligibility and availability.
-   [ ] Test proposal expiry and token security.
-   [ ] Test patient acceptance and decline.
-   [ ] Test rescheduling and preservation of the original confirmed
    slot.
-   [ ] Test cancellation and reminder invalidation.
-   [ ] Test concurrent booking and double-booking protection.
-   [ ] Test timezone handling and reminder scheduling.
-   [ ] Test notification failures, retries and idempotency.
-   [ ] Test role permissions.

**Dependencies:** Healthcare Services, Healthcare Professionals,
eligibility, locations and availability.

------------------------------------------------------------------------

## 5. Healthcare Locations

### Current status

Healthcare Locations management is implemented using the existing
`HealthcareLocation` Prisma model and Neon database. Administrators can
create, list, view, edit, activate and deactivate locations. The workflow
uses server-side permission checks and audit logging. Four fictional
development locations have been created for testing.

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
-   [x] Display location information, contact details, status, timestamps
    and related-record counts on the individual details page.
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
-   [x] Record location creation, updates and status changes in the audit
    log.
-   [x] Add server-side permission checks for reading, creating, editing
    and changing location status.
-   [x] Preserve location records and relationships; permanent deletion
    is not provided.
-   [x] Add the Healthcare Locations item to admin navigation for roles
    with location-read permission.

### 5.2 Healthcare Locations permissions

The implemented and tested access model is:

| Role | Read/view | Create | Edit | Activate/deactivate |
|---|---|---|---|---|
| Super Admin | Yes | Yes | Yes | Yes |
| Admin | Yes | Yes | Yes | Yes |
| Appointment Manager | Yes | No | No | No |
| Content Manager | No | No | No | No |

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
-   [x] Verify audit-log entries directly for creation, editing and
    status changes in the Neon database.
-   [x] Verify that deactivating a location does not automatically
    deactivate or delete its professional-location assignment. Preserve
    related records and relationships; do not silently delete or modify
    them.
-   [ ] Review dependency-aware deactivation behaviour for availability
    schedules and future appointments before those workflows are
    operational.
-   [ ] Ensure inactive locations are excluded from new professional
    assignments and location-specific availability.
-   [x] Replace the browser-native deactivation prompt with a custom
    confirmation modal that requires a reason and enforces the 2,000
    character limit.
-   [x] Verify the custom deactivation modal and status update workflow.
-   [ ] Complete broader responsive behaviour and accessibility testing.
-   [ ] Test location edit slug changes with a new unique name and verify
    the resulting details route.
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
-   Professional Location Assignments are now implemented and
    functionally tested against this Healthcare Locations workflow.
-   Location-specific availability and appointment integration depend on
    the active professional-location assignment workflow.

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

-   [x] Review the existing `ProfessionalLocation` model, relationships
    and constraints; reuse the existing schema without a migration.
-   [x] Confirm the database-level unique constraint on
    `[professionalId, locationId]` prevents duplicate assignment records.
-   [x] Review the existing professional-location assignment actions,
    component and professional detail query.
-   [x] Assign approved, operationally active professionals to active
    healthcare locations.
-   [x] Exclude locations already assigned to the professional from the
    new-assignment dropdown, including inactive existing assignments.
-   [x] Preserve inactive assignment records and provide a separate
    reactivation action rather than creating duplicates.
-   [x] Activate and deactivate assignments without deleting records.
-   [x] Require a reason for assignment deactivation.
-   [x] Prevent assignment activation when the professional is not
    approved and operationally active or the healthcare location is
    inactive.
-   [x] Preserve assignment records and associated availability
    relationships when an assignment is deactivated.
-   [x] Record assignment creation, activation and deactivation in the
    audit log.
-   [x] Enforce server-side `professionals.manageLocations` permission.
-   [x] Allow Super Admin and Admin to manage professional-location
    assignments.
-   [x] Allow Appointment Manager read-only access to professional
    location assignments.
-   [x] Keep Content Manager outside the Healthcare Professionals module.

**Functional testing completed**

-   [x] Assign an active healthcare location to an approved, active
    professional and verify persistence on the professional details page.
-   [x] Deactivate an assignment with a reason and verify the assignment
    becomes inactive while the location remains active.
-   [x] Reactivate an existing inactive assignment and verify no duplicate
    record is created.
-   [x] Verify an already assigned location is excluded from the new
    assignment dropdown.
-   [x] Deactivate a healthcare location and verify its existing
    professional assignment is preserved.
-   [x] Verify assignment reactivation is disabled when the associated
    healthcare location is inactive.
-   [x] Verify Super Admin and Admin can manage assignments.
-   [x] Verify Appointment Manager has read-only access.
-   [x] Verify Content Manager has no access to the Healthcare
    Professionals module.
-   [x] Verify assignment creation, deactivation and activation audit
    records directly in the Neon database.
-   [x] Run `npx tsc --noEmit`.
-   [x] Run `npm run lint`.

**Remaining integration work**

-   [ ] Use active professional-location assignments for
    location-specific availability and appointment eligibility.
-   [ ] Test location assignment and availability conflict rules when
    location-specific availability is implemented.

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
-   [x] Add the initial Create Availability page and form.
-   [x] Load eligible professionals for schedule creation (approved
    profile and active operational status).
-   [x] Create global availability schedules associated with a
    professional and appointment mode.
-   [x] Support multiple days and time periods through separate schedule
    records.
-   [x] Support optional effective-from and effective-until dates.
-   [x] Validate submitted days, appointment modes, times and
    effective-date ranges server-side.
-   [x] Prevent end times that are not later than start times.
-   [x] Prevent overlapping active global schedules for the same
    professional, day and appointment mode when their effective-date
    windows overlap.
-   [x] Allow adjacent time periods that do not overlap.
-   [x] Record schedule creation in the audit log within the database
    transaction.
-   [x] Enforce server-side availability read and create permissions.
-   [x] Reuse the existing Prisma schema; no migration was required for
    the initial global schedule workflow.
-   [x] Test availability editing, activation and deactivation,
    including successful persistence and invalid-input rejection.

**Outstanding**

-   [ ] Complete end-to-end testing of the Create Availability page and
    form against a real eligible professional.
-   [ ] Test server-side validation and overlap handling against
    existing database records, including concurrent submissions.
-   [ ] Resolve or verify any pre-existing conflicting test schedules
    before further functional testing.
-   [x] Implement editing of existing availability periods.
-   [x] Implement activation/deactivation of availability periods.
-   [x] Apply overlap and effective-date validation consistently to
    editing and reactivation.
-   [x] Implement and functionally test professional-location
    assignments before introducing location-specific schedules.
-   [ ] Associate location-specific availability with an active
    professional-location assignment and active healthcare location.
-   [ ] Create exceptions for annual leave, sick leave, training,
    personal time and other approved reasons.
-   [ ] Support professional-specific and organisation/location-wide
    exceptions as designed.
-   [ ] Check confirmed bookings and active holds before changing or
    deactivating schedules once appointment workflows exist.
-   [ ] Flag conflicts for review rather than silently changing existing
    appointments.
-   [ ] Complete role-based permission testing, responsive checks and
    accessibility review.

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
-   [x] Test professional-location assignment creation, duplicate
    prevention, activation/deactivation, reactivation, permissions and
    audit logging.
-   [ ] Test location assignment and availability conflict rules.
-   [ ] Test Availability listing filters, tabs and pagination with
    representative database records.
-   [ ] Test global schedule creation with an approved and active
    professional.
-   [ ] Test invalid time ranges and invalid effective-date ranges.
-   [ ] Test overlapping and adjacent schedules for the same
    professional, day and appointment mode.
-   [ ] Test effective-date overlap boundaries and concurrent schedule
    submissions.
-   [ ] Test availability permissions for Super Admin, Admin,
    Appointment Manager and unauthorised roles.
-   [ ] Test availability exception workflows when implemented.
-   [ ] Test responsive behaviour and accessibility.

**Audit status:** The Healthcare Professionals folder has been reviewed.
Profile creation, listing, detail viewing, profile review, operational
status management, credential/document workflows, professional-service
assignments, profile editing and core professional eligibility
evaluation are implemented. Profile editing includes image replacement
and audit logging. Server-side professional image signature validation
and private credential-document size/signature validation are
implemented and tested. Professional-location assignments remain
outstanding. The Availability listing, global schedule creation, editing
and activation/deactivation workflows are implemented and functionally
tested. Location-specific schedules, exceptions and broader permission,
responsive and accessibility testing remain outstanding. Automatic
client-side refresh of eligibility after credential changes is a
deferred UX improvement.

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
-   [ ] Notifications and background jobs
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

### Completed: Service Pricing and Appointment Modes

-   [x] Test all pricing types and positive-price validation.
-   [x] Test appointment-mode additions and removals.
-   [x] Verify audit history for pricing and mode changes.
-   [ ] Verify historical appointment snapshots once appointment
    workflows exist.

### Completed: Healthcare Professionals --- Professional-Service Assignments

-   [x] Inspect existing Prisma models and professional/service workflows.
-   [x] Implement assignment management and appointment-mode configuration.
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
-   [x] Enforce eligibility checks server-side when creating assignments.
-   [x] Display eligibility results for existing assignments.
-   [x] Test eligible/ineligible outcomes and restoration after correcting
    credential mismatches and re-verifying credentials.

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
audit-log verification, dependency-aware deactivation review, slug-change
testing, address-format review, and responsive/accessibility checks remain
open. These do not block beginning Professional Location Assignments.

### Completed: Healthcare Professionals --- Professional Location Assignments

-   [x] Review the existing `ProfessionalLocation` model, relationships
    and unique constraint.
-   [x] Review the existing assignment actions, component, permissions
    and professional detail query.
-   [x] Assign approved, operationally active professionals to active
    healthcare locations.
-   [x] Prevent duplicate assignments and exclude already assigned
    locations from the new-assignment dropdown.
-   [x] Reactivate existing inactive assignments rather than creating
    duplicate records.
-   [x] Implement activation/deactivation with a required reason for
    deactivation.
-   [x] Prevent activation when the professional is not approved and
    active or the healthcare location is inactive.
-   [x] Preserve assignment records and relationships when deactivated.
-   [x] Record assignment creation, activation and deactivation in the
    audit log.
-   [x] Enforce server-side permissions and verify role access.
-   [x] Test assignment creation, duplicate prevention, activation,
    deactivation, reactivation and inactive-location restrictions.
-   [x] Verify audit-log records directly in Neon.
-   [x] Run `npx tsc --noEmit` and `npm run lint`.
-   [x] Commit and push the completed changes.

### After Professional Location Assignments: Location-specific Availability

1.  Associate location-specific schedules with an active
    professional-location assignment and active healthcare location.
2.  Validate location-aware schedule creation, editing, activation and
    overlap rules.
3.  Preserve existing global schedule behaviour.
4.  Test location-specific availability and interactions with global
    schedules.

### After Location-specific Availability: Availability Exceptions

1.  Implement exceptions for annual leave, sick leave, training,
    personal time and other approved reasons.
2.  Support professional-specific and organisation/location-wide
    exceptions as designed.
3.  Flag conflicts for review once appointment workflows exist.
4.  Test exception workflows and their scheduling effects.

### Remaining Availability Work

-   [ ] Complete end-to-end global schedule creation testing against a
    real eligible professional.
-   [ ] Test overlap validation and concurrent submissions against
    actual records.
-   [ ] Resolve or verify pre-existing conflicting test schedules.
-   [ ] Complete broader Availability permission testing.
-   [ ] Complete responsive and accessibility checks.

**Completed in the global availability milestone:** Global schedule
listing, creation, editing and activation/deactivation workflows are
implemented. Editing, activation/deactivation, invalid time/date
validation and persistence were functionally tested. `npx tsc --noEmit`
and `npm run lint` passed, and the editing/status-management changes
were committed and pushed. Global schedule creation edge-case testing
and broader permission testing remain outstanding.

### After Healthcare Professionals and Availability

1.  Appointments --- database-backed list and operational workflows.
2.  Integrate professional eligibility, healthcare locations, regular
    availability and exceptions into professional selection.
3.  Continue with other modules when their dependencies are ready.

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

-   The initial Availability implementation supports global schedules
    only. A null professional-location relationship represents a global
    schedule; location-specific schedules are deferred until
    professional-location assignments are implemented.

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
-   Four fictional healthcare locations have been created for development
    testing. They must be replaced or verified against ZAHI's real
    operational locations before production.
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
    tested, including assignment lifecycle, duplicate prevention,
    inactive-location restrictions, role permissions and audit logging.
-   Location-specific schedules, availability exceptions and appointment
    integration remain outstanding and depend on Professional Location
    Assignments.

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
    access, Appointment Manager has read-only access, and Content Manager
    has no access. Four fictional development locations have been
    created. Broader validation, audit-log, dependency-aware
    deactivation, slug-change, responsive and accessibility checks remain
    outstanding.
-   The immediate development priority is Professional Location
    Assignments. This work has already been started in code but is not
    complete or functionally tested. Review the existing assignment UI,
    server actions, permissions and professional detail query against the
    completed Healthcare Locations workflow, then implement and test
    assignment creation, duplicate prevention, activation/deactivation,
    reactivation and audit logging.
-   The next implementation priority is location-specific availability,
    followed by availability exceptions.
    Complete remaining global schedule creation edge-case and permission
    tests, as well as broader responsive and accessibility checks.
    Proceed to Appointments only after these dependencies are
    sufficiently complete, integrating eligibility, locations and
    availability into professional selection.

-   Appointment acceptance is not the public appointment booking
    workflow.

-   Appointments currently use hardcoded demonstration data.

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