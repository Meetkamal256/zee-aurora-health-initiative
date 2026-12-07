
-- ============================================================
-- 1. FOLLOW-UP TASKS
-- Exactly one parent must be assigned to each task.
-- ============================================================

ALTER TABLE "follow_up_tasks"
ADD CONSTRAINT "follow_up_tasks_exactly_one_parent_check"
CHECK (
    num_nonnulls(
        "appointmentId",
        "enquiryId",
        "trainingRegistrationId"
    ) = 1
);


-- ============================================================
-- 2. APPOINTMENTS
-- Preferred end must be later than preferred start
-- when both values are supplied.
-- ============================================================

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_preferred_time_check"
CHECK (
    "preferredStartAt" IS NULL
    OR "preferredEndAt" IS NULL
    OR "preferredEndAt" > "preferredStartAt"
);


-- ============================================================
-- 3. APPOINTMENT PROPOSALS
-- ============================================================

ALTER TABLE "appointment_proposals"
ADD CONSTRAINT "appointment_proposals_time_check"
CHECK ("endAt" > "startAt");

ALTER TABLE "appointment_proposals"
ADD CONSTRAINT "appointment_proposals_duration_check"
CHECK ("durationMinutes" > 0);

ALTER TABLE "appointment_proposals"
ADD CONSTRAINT "appointment_proposals_buffer_check"
CHECK ("bufferMinutes" >= 0);


-- ============================================================
-- 4. APPOINTMENT RESERVATIONS
-- Reserved interval must contain the actual appointment.
-- ============================================================

ALTER TABLE "appointment_reservations"
ADD CONSTRAINT "appointment_reservations_time_check"
CHECK (
    "endAt" > "startAt"
    AND "reservedEndAt" > "reservedStartAt"
);

ALTER TABLE "appointment_reservations"
ADD CONSTRAINT "appointment_reservations_buffer_range_check"
CHECK (
    "reservedStartAt" <= "startAt"
    AND "reservedEndAt" >= "endAt"
);


-- ============================================================
-- 5. AVAILABILITY EXCEPTIONS
-- ============================================================

ALTER TABLE "availability_exceptions"
ADD CONSTRAINT "availability_exceptions_time_check"
CHECK ("endAt" > "startAt");


-- ============================================================
-- 6. PROFESSIONAL AVAILABILITY
-- Each record represents one day.
-- Overnight availability should use two records.
-- ============================================================

ALTER TABLE "professional_availabilities"
ADD CONSTRAINT "professional_availabilities_time_check"
CHECK ("endTime" > "startTime");

ALTER TABLE "professional_availabilities"
ADD CONSTRAINT "professional_availabilities_effective_date_check"
CHECK (
    "effectiveFrom" IS NULL
    OR "effectiveUntil" IS NULL
    OR "effectiveUntil" >= "effectiveFrom"
);


-- ============================================================
-- 7. PREVENT OVERLAPPING PROFESSIONAL RESERVATIONS
-- Uses half-open intervals [start, end).
-- Both HELD and CONFIRMED reservations are protected.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "appointment_reservations"
ADD CONSTRAINT "appointment_reservations_no_overlap"
EXCLUDE USING GIST (
    "professionalId" WITH =,
    (tsrange(
        "reservedStartAt",
        "reservedEndAt",
        '[)'
    )) WITH &&
)
WHERE (
    "status" IN ('HELD', 'CONFIRMED')
);


-- ============================================================
-- 8. APPOINTMENT PROPOSAL UNIQUENESS
-- Only one proposal awaiting a patient response per appointment.
-- Historical, expired, declined and withdrawn proposals remain.
-- ============================================================

CREATE UNIQUE INDEX "appointment_proposals_one_outstanding_per_appointment"
ON "appointment_proposals" ("appointmentId")
WHERE "status" = 'AWAITING_RESPONSE';


-- ============================================================
-- 9. APPOINTMENT ASSIGNMENT HISTORY CONSISTENCY
-- ADMIN records must only use admin assignment fields.
-- PROFESSIONAL records must only use professional fields.
-- At least one side of the assignment must be present.
-- ============================================================

ALTER TABLE "appointment_assignment_history"
ADD CONSTRAINT "appointment_assignment_history_consistency_check"
CHECK (
    (
        "assignmentType" = 'ADMIN'
        AND "previousProfessionalId" IS NULL
        AND "newProfessionalId" IS NULL
        AND (
            "previousAdminId" IS NOT NULL
            OR "newAdminId" IS NOT NULL
        )
    )
    OR
    (
        "assignmentType" = 'PROFESSIONAL'
        AND "previousAdminId" IS NULL
        AND "newAdminId" IS NULL
        AND (
            "previousProfessionalId" IS NOT NULL
            OR "newProfessionalId" IS NOT NULL
        )
    )
);


-- ============================================================
-- 10. TRAINING SESSION BASIC CONSTRAINTS
-- ============================================================

ALTER TABLE "training_sessions"
ADD CONSTRAINT "training_sessions_time_check"
CHECK ("endAt" > "startAt");

ALTER TABLE "training_sessions"
ADD CONSTRAINT "training_sessions_capacity_check"
CHECK ("capacity" > 0);


-- ============================================================
-- 11. HEALTHCARE SERVICE CONSTRAINTS
-- ============================================================

ALTER TABLE "healthcare_services"
ADD CONSTRAINT "healthcare_services_duration_check"
CHECK ("defaultDurationMinutes" > 0);

ALTER TABLE "healthcare_services"
ADD CONSTRAINT "healthcare_services_buffer_check"
CHECK ("bufferMinutes" >= 0);


-- ============================================================
-- 12. SERVICE PRICING CONSISTENCY
-- FIXED_PRICE and STARTING_PRICE require an amount.
-- PRICE_ON_REQUEST and NO_PRICE_DISPLAY must not have one.
-- Any supplied amount must be non-negative.
-- ============================================================

ALTER TABLE "healthcare_services"
ADD CONSTRAINT "healthcare_services_pricing_check"
CHECK (
    (
        "priceAmount" IS NULL
        OR "priceAmount" >= 0
    )
    AND
    (
        (
            "pricingType" IN ('FIXED_PRICE', 'STARTING_PRICE')
            AND "priceAmount" IS NOT NULL
        )
        OR
        (
            "pricingType" IN ('PRICE_ON_REQUEST', 'NO_PRICE_DISPLAY')
            AND "priceAmount" IS NULL
        )
    )
);


-- ============================================================
-- 13. PROFESSIONAL CREDENTIAL DATE CONSISTENCY
-- ============================================================

ALTER TABLE "professional_credentials"
ADD CONSTRAINT "professional_credentials_date_check"
CHECK (
    "issueDate" IS NULL
    OR "expiryDate" IS NULL
    OR "expiryDate" >= "issueDate"
);


-- ============================================================
-- 14. FILE SIZE VALIDATION
-- ============================================================

ALTER TABLE "professional_credential_documents"
ADD CONSTRAINT "professional_credential_documents_file_size_check"
CHECK ("fileSize" > 0);

ALTER TABLE "media_assets"
ADD CONSTRAINT "media_assets_file_size_check"
CHECK ("fileSize" > 0);


-- ============================================================
-- 15. HEALTHCARE LOCATION COORDINATE VALIDATION
-- ============================================================

ALTER TABLE "healthcare_locations"
ADD CONSTRAINT "healthcare_locations_latitude_check"
CHECK (
    "latitude" IS NULL
    OR ("latitude" >= -90 AND "latitude" <= 90)
);

ALTER TABLE "healthcare_locations"
ADD CONSTRAINT "healthcare_locations_longitude_check"
CHECK (
    "longitude" IS NULL
    OR ("longitude" >= -180 AND "longitude" <= 180)
);


-- ============================================================
-- 16. TRAINING WAITLIST POSITION
-- ============================================================

ALTER TABLE "training_waitlist_entries"
ADD CONSTRAINT "training_waitlist_entries_position_check"
CHECK ("position" > 0);


-- ============================================================
-- 17. HEALTH RESOURCE VERSION
-- ============================================================

ALTER TABLE "health_resource_versions"
ADD CONSTRAINT "health_resource_versions_number_check"
CHECK ("versionNumber" > 0);


-- ============================================================
-- 18. TRAINING REGISTRATION DEADLINE
-- Registration must close before or when the session starts.
-- ============================================================

ALTER TABLE "training_sessions"
ADD CONSTRAINT "training_sessions_registration_deadline_check"
CHECK (
    "registrationDeadline" IS NULL
    OR "registrationDeadline" <= "startAt"
);
