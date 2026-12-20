-- ============================================================
-- PROFESSIONAL AVAILABILITY
-- Prevent overlapping active schedules for the same
-- professional and weekday, regardless of location or mode.
--
-- Time ranges use [) boundaries:
-- adjacent schedules are allowed.
--
-- Effective date ranges use [] boundaries:
-- both effective dates are inclusive.
-- NULL boundaries represent unbounded dates.
-- ============================================================

ALTER TABLE "professional_availabilities"
ADD CONSTRAINT "professional_availabilities_no_overlap"
EXCLUDE USING GIST (
    "professionalId" WITH =,
    "dayOfWeek" WITH =,
    (
        tsrange(
            DATE '2000-01-01' + "startTime",
            DATE '2000-01-01' + "endTime",
            '[)'
        )
    ) WITH &&,
    (
        daterange(
            "effectiveFrom",
            "effectiveUntil",
            '[]'
        )
    ) WITH &&
)
WHERE ("isActive" = true);