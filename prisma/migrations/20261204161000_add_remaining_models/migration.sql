-- CreateEnum
CREATE TYPE "ProfessionalProfileStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ProfessionalOperationalStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CredentialType" AS ENUM ('DEGREE', 'PROFESSIONAL_LICENSE', 'SPECIALIST_CERTIFICATION', 'TRAINING_CERTIFICATE', 'OTHER');

-- CreateEnum
CREATE TYPE "CredentialVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'REVOKED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "CredentialVerificationMethod" AS ENUM ('OFFICIAL_ONLINE_REGISTER', 'ISSUING_INSTITUTION', 'PROFESSIONAL_BODY', 'OTHER');

-- CreateEnum
CREATE TYPE "CredentialDocumentReviewStatus" AS ENUM ('PENDING_REVIEW', 'ACCEPTED', 'REJECTED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "AppointmentMode" AS ENUM ('IN_PERSON', 'HOME_VISIT', 'VIRTUAL');

-- CreateEnum
CREATE TYPE "ServicePricingType" AS ENUM ('FIXED_PRICE', 'STARTING_PRICE', 'PRICE_ON_REQUEST', 'NO_PRICE_DISPLAY');

-- CreateEnum
CREATE TYPE "ServiceCredentialMatchMode" AS ENUM ('ALL_OF', 'ANY_OF');

-- CreateEnum
CREATE TYPE "ServiceEligibilityStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED');

-- CreateEnum
CREATE TYPE "HealthcareLocationType" AS ENUM ('CLINIC', 'HOSPITAL', 'HEALTHCARE_CENTRE', 'OTHER');

-- CreateEnum
CREATE TYPE "DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- CreateEnum
CREATE TYPE "AvailabilityExceptionType" AS ENUM ('ANNUAL_LEAVE', 'SICK_LEAVE', 'TRAINING', 'PERSONAL', 'ORGANISATION_CLOSURE', 'OTHER');

-- CreateEnum
CREATE TYPE "TrainingSessionStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'FULL', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TrainingRegistrationStatus" AS ENUM ('CONFIRMED', 'WAITLISTED', 'CANCELLED', 'ATTENDED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "TrainingWaitlistStatus" AS ENUM ('WAITING', 'OFFERED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'REMOVED');

-- CreateEnum
CREATE TYPE "TrainingAttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'EXCUSED');

-- CreateEnum
CREATE TYPE "HealthResourceType" AS ENUM ('ARTICLE', 'DOWNLOADABLE_RESOURCE');

-- CreateEnum
CREATE TYPE "HealthResourceStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContentReviewDecision" AS ENUM ('APPROVED', 'CHANGES_REQUESTED');

-- CreateEnum
CREATE TYPE "MediaVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "HealthResourceMediaRole" AS ENUM ('FEATURED_IMAGE', 'INLINE_IMAGE', 'DOWNLOADABLE_ATTACHMENT');

-- CreateEnum
CREATE TYPE "AppointmentSource" AS ENUM ('WEBSITE', 'ADMIN', 'PHONE', 'EMAIL', 'WHATSAPP', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('REQUESTED', 'UNDER_REVIEW', 'PROPOSAL_SENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'DECLINED', 'NO_SHOW', 'VOIDED');

-- CreateEnum
CREATE TYPE "AppointmentCancellationReason" AS ENUM ('PATIENT_REQUEST', 'PROFESSIONAL_UNAVAILABLE', 'LOCATION_UNAVAILABLE', 'ORGANISATION_CLOSURE', 'SCHEDULING_CONFLICT', 'DUPLICATE_REQUEST', 'SERVICE_UNAVAILABLE', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentContactType" AS ENUM ('PATIENT', 'REPRESENTATIVE');

-- CreateEnum
CREATE TYPE "AppointmentProposalStatus" AS ENUM ('DRAFT', 'AWAITING_RESPONSE', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "AppointmentResponseMethod" AS ENUM ('SECURE_LINK', 'PHONE', 'EMAIL', 'WHATSAPP', 'IN_PERSON', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentReservationStatus" AS ENUM ('HELD', 'CONFIRMED', 'RELEASED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "AppointmentAssignmentType" AS ENUM ('ADMIN', 'PROFESSIONAL');

-- CreateEnum
CREATE TYPE "AppointmentContactChangeReason" AS ENUM ('PATIENT_REQUEST', 'REPRESENTATIVE_CHANGE', 'CONTACT_DETAILS_CORRECTION', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentCommunicationChannel" AS ENUM ('EMAIL', 'PHONE', 'WHATSAPP', 'SMS', 'IN_PERSON', 'OTHER');

-- CreateEnum
CREATE TYPE "AppointmentCommunicationDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('APPOINTMENT_PROPOSAL', 'APPOINTMENT_CONFIRMATION', 'APPOINTMENT_CANCELLATION', 'APPOINTMENT_REMINDER', 'APPOINTMENT_RESCHEDULED', 'TRAINING_REGISTRATION', 'TRAINING_WAITLIST_OFFER', 'TRAINING_REMINDER', 'GENERAL');

-- CreateEnum
CREATE TYPE "NotificationAttemptStatus" AS ENUM ('PROCESSING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'AWAITING_RESPONSE', 'RESOLVED', 'CLOSED', 'SPAM');

-- CreateEnum
CREATE TYPE "FollowUpTaskStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateTable
CREATE TABLE "healthcare_professionals" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "jobTitle" TEXT NOT NULL,
    "specialty" TEXT,
    "bio" TEXT,
    "image" TEXT,
    "showOnWebsite" BOOLEAN NOT NULL DEFAULT false,
    "profileStatus" "ProfessionalProfileStatus" NOT NULL DEFAULT 'PENDING',
    "operationalStatus" "ProfessionalOperationalStatus" NOT NULL DEFAULT 'INACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "healthcare_professionals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_credentials" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "credentialName" TEXT NOT NULL,
    "credentialType" "CredentialType" NOT NULL,
    "issuingBody" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "issueDate" DATE,
    "expiryDate" DATE,
    "verificationStatus" "CredentialVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credential_verifications" (
    "id" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "reviewedById" TEXT NOT NULL,
    "status" "CredentialVerificationStatus" NOT NULL,
    "verificationMethod" "CredentialVerificationMethod" NOT NULL,
    "verificationReference" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credential_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_credential_documents" (
    "id" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "reviewStatus" "CredentialDocumentReviewStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "uploadedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_credential_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credential_document_reviews" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "reviewedById" TEXT NOT NULL,
    "status" "CredentialDocumentReviewStatus" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credential_document_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "healthcare_service_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "healthcare_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "healthcare_services" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "shortDescription" TEXT,
    "description" TEXT,
    "defaultDurationMinutes" INTEGER NOT NULL,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 0,
    "preAppointmentInstructions" TEXT,
    "pricingType" "ServicePricingType" NOT NULL DEFAULT 'NO_PRICE_DISPLAY',
    "priceAmount" DECIMAL(10,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "eligibilityStatus" "ServiceEligibilityStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "eligibilityApprovedById" TEXT,
    "eligibilityApprovedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "acceptsAppointments" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "healthcare_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_appointment_modes" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "mode" "AppointmentMode" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_appointment_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_services" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_service_modes" (
    "id" TEXT NOT NULL,
    "professionalServiceId" TEXT NOT NULL,
    "mode" "AppointmentMode" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "professional_service_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_credential_requirement_groups" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "matchMode" "ServiceCredentialMatchMode" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_credential_requirement_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_credential_requirements" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "credentialType" "CredentialType" NOT NULL,
    "credentialName" TEXT,
    "issuingBody" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_credential_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "healthcare_locations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "type" "HealthcareLocationType" NOT NULL DEFAULT 'OTHER',
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "postalCode" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" TEXT,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "healthcare_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_locations" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_availabilities" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "professionalLocationId" TEXT,
    "mode" "AppointmentMode" NOT NULL,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "startTime" TIME(0) NOT NULL,
    "endTime" TIME(0) NOT NULL,
    "effectiveFrom" DATE,
    "effectiveUntil" DATE,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "professional_availabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability_exceptions" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT,
    "locationId" TEXT,
    "type" "AvailabilityExceptionType" NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "isAllDay" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "availability_exceptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_programmes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "shortDescription" TEXT,
    "image" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_programmes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_sessions" (
    "id" TEXT NOT NULL,
    "programmeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "locationId" TEXT,
    "capacity" INTEGER NOT NULL,
    "registrationDeadline" TIMESTAMP(3),
    "status" "TrainingSessionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_registrations" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "organisation" TEXT,
    "status" "TrainingRegistrationStatus" NOT NULL DEFAULT 'CONFIRMED',
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_waitlist_entries" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "status" "TrainingWaitlistStatus" NOT NULL DEFAULT 'WAITING',
    "offeredAt" TIMESTAMP(3),
    "offerExpiresAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_waitlist_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_attendance" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "status" "TrainingAttendanceStatus" NOT NULL,
    "markedById" TEXT NOT NULL,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_resource_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_resource_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_resources" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "resourceType" "HealthResourceType" NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" TEXT NOT NULL,
    "status" "HealthResourceStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "publishedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_resource_versions" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "health_resource_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_review_history" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "ContentReviewDecision" NOT NULL,
    "comments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_review_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "altText" TEXT,
    "visibility" "MediaVisibility" NOT NULL DEFAULT 'PRIVATE',
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_resource_media" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "role" "HealthResourceMediaRole" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "health_resource_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "source" "AppointmentSource" NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'REQUESTED',
    "patientName" TEXT NOT NULL,
    "patientEmail" TEXT,
    "patientPhone" TEXT NOT NULL,
    "contactType" "AppointmentContactType" NOT NULL DEFAULT 'PATIENT',
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT,
    "contactPhone" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "professionalId" TEXT,
    "locationId" TEXT,
    "mode" "AppointmentMode",
    "preferredStartAt" TIMESTAMP(3),
    "preferredEndAt" TIMESTAMP(3),
    "serviceNameSnapshot" TEXT,
    "serviceDurationMinutesSnapshot" INTEGER,
    "servicePriceAmountSnapshot" DECIMAL(10,2),
    "serviceCurrencySnapshot" TEXT,
    "serviceInstructionsSnapshot" TEXT,
    "servicePricingTypeSnapshot" "ServicePricingType",
    "professionalNameSnapshot" TEXT,
    "locationNameSnapshot" TEXT,
    "locationAddressSnapshot" TEXT,
    "appointmentModeSnapshot" "AppointmentMode",
    "ownerAdminId" TEXT,
    "createdById" TEXT,
    "privacyAcknowledged" BOOLEAN NOT NULL DEFAULT false,
    "privacyAcknowledgedAt" TIMESTAMP(3),
    "requestNotes" TEXT,
    "cancellationReason" "AppointmentCancellationReason",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_proposals" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "locationId" TEXT,
    "mode" "AppointmentMode" NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 0,
    "serviceNameSnapshot" TEXT NOT NULL,
    "servicePricingTypeSnapshot" "ServicePricingType" NOT NULL,
    "servicePriceAmountSnapshot" DECIMAL(10,2),
    "serviceCurrencySnapshot" TEXT NOT NULL,
    "serviceInstructionsSnapshot" TEXT,
    "professionalNameSnapshot" TEXT NOT NULL,
    "locationNameSnapshot" TEXT,
    "locationAddressSnapshot" TEXT,
    "status" "AppointmentProposalStatus" NOT NULL DEFAULT 'DRAFT',
    "expiresAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "responseMethod" "AppointmentResponseMethod",
    "withdrawalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_response_tokens" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_response_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_reservations" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "proposalId" TEXT,
    "professionalId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "reservedStartAt" TIMESTAMP(3) NOT NULL,
    "reservedEndAt" TIMESTAMP(3) NOT NULL,
    "status" "AppointmentReservationStatus" NOT NULL DEFAULT 'HELD',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_status_history" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "previousStatus" "AppointmentStatus",
    "newStatus" "AppointmentStatus" NOT NULL,
    "changedById" TEXT,
    "actorType" "ActorType" NOT NULL DEFAULT 'USER',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_assignment_history" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "assignmentType" "AppointmentAssignmentType" NOT NULL,
    "previousAdminId" TEXT,
    "newAdminId" TEXT,
    "previousProfessionalId" TEXT,
    "newProfessionalId" TEXT,
    "changedById" TEXT,
    "actorType" "ActorType" NOT NULL DEFAULT 'USER',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_assignment_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_contact_history" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "previousType" "AppointmentContactType",
    "newType" "AppointmentContactType" NOT NULL,
    "previousName" TEXT,
    "newName" TEXT NOT NULL,
    "previousEmail" TEXT,
    "newEmail" TEXT,
    "previousPhone" TEXT,
    "newPhone" TEXT NOT NULL,
    "reason" "AppointmentContactChangeReason" NOT NULL,
    "changedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_contact_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_communications" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "channel" "AppointmentCommunicationChannel" NOT NULL,
    "direction" "AppointmentCommunicationDirection" NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "summary" TEXT NOT NULL,
    "outcome" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_communications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_outbox" (
    "id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "appointmentId" TEXT,
    "trainingRegistrationId" TEXT,
    "recipientName" TEXT,
    "recipientEmail" TEXT,
    "recipientPhone" TEXT,
    "templateKey" TEXT NOT NULL,
    "payload" JSONB,
    "idempotencyKey" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_attempts" (
    "id" TEXT NOT NULL,
    "outboxId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "status" "NotificationAttemptStatus" NOT NULL,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "providerMessageId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enquiries" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "source" "AppointmentSource" NOT NULL DEFAULT 'WEBSITE',
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "assignedToId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follow_up_tasks" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "FollowUpTaskStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "TaskPriority" NOT NULL DEFAULT 'NORMAL',
    "appointmentId" TEXT,
    "enquiryId" TEXT,
    "trainingRegistrationId" TEXT,
    "dueAt" TIMESTAMP(3),
    "assignedToId" TEXT,
    "createdById" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "completedById" TEXT,
    "completionNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "follow_up_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "healthcare_professionals_profileStatus_idx" ON "healthcare_professionals"("profileStatus");

-- CreateIndex
CREATE INDEX "healthcare_professionals_operationalStatus_idx" ON "healthcare_professionals"("operationalStatus");

-- CreateIndex
CREATE INDEX "healthcare_professionals_showOnWebsite_idx" ON "healthcare_professionals"("showOnWebsite");

-- CreateIndex
CREATE INDEX "professional_credentials_professionalId_idx" ON "professional_credentials"("professionalId");

-- CreateIndex
CREATE INDEX "professional_credentials_verificationStatus_idx" ON "professional_credentials"("verificationStatus");

-- CreateIndex
CREATE INDEX "professional_credentials_credentialType_idx" ON "professional_credentials"("credentialType");

-- CreateIndex
CREATE INDEX "professional_credentials_expiryDate_idx" ON "professional_credentials"("expiryDate");

-- CreateIndex
CREATE INDEX "credential_verifications_credentialId_createdAt_idx" ON "credential_verifications"("credentialId", "createdAt");

-- CreateIndex
CREATE INDEX "credential_verifications_reviewedById_idx" ON "credential_verifications"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "professional_credential_documents_storageKey_key" ON "professional_credential_documents"("storageKey");

-- CreateIndex
CREATE INDEX "professional_credential_documents_credentialId_idx" ON "professional_credential_documents"("credentialId");

-- CreateIndex
CREATE INDEX "professional_credential_documents_reviewStatus_idx" ON "professional_credential_documents"("reviewStatus");

-- CreateIndex
CREATE INDEX "professional_credential_documents_uploadedById_idx" ON "professional_credential_documents"("uploadedById");

-- CreateIndex
CREATE INDEX "professional_credential_documents_reviewedById_idx" ON "professional_credential_documents"("reviewedById");

-- CreateIndex
CREATE INDEX "credential_document_reviews_documentId_createdAt_idx" ON "credential_document_reviews"("documentId", "createdAt");

-- CreateIndex
CREATE INDEX "credential_document_reviews_reviewedById_idx" ON "credential_document_reviews"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "healthcare_service_categories_slug_key" ON "healthcare_service_categories"("slug");

-- CreateIndex
CREATE INDEX "healthcare_service_categories_isActive_sortOrder_idx" ON "healthcare_service_categories"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "healthcare_services_slug_key" ON "healthcare_services"("slug");

-- CreateIndex
CREATE INDEX "healthcare_services_categoryId_isActive_sortOrder_idx" ON "healthcare_services"("categoryId", "isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "healthcare_services_isActive_acceptsAppointments_idx" ON "healthcare_services"("isActive", "acceptsAppointments");

-- CreateIndex
CREATE INDEX "healthcare_services_eligibilityStatus_idx" ON "healthcare_services"("eligibilityStatus");

-- CreateIndex
CREATE UNIQUE INDEX "service_appointment_modes_serviceId_mode_key" ON "service_appointment_modes"("serviceId", "mode");

-- CreateIndex
CREATE INDEX "professional_services_serviceId_isActive_idx" ON "professional_services"("serviceId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "professional_services_professionalId_serviceId_key" ON "professional_services"("professionalId", "serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "professional_service_modes_professionalServiceId_mode_key" ON "professional_service_modes"("professionalServiceId", "mode");

-- CreateIndex
CREATE INDEX "service_credential_requirement_groups_serviceId_idx" ON "service_credential_requirement_groups"("serviceId");

-- CreateIndex
CREATE INDEX "service_credential_requirements_groupId_idx" ON "service_credential_requirements"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "healthcare_locations_slug_key" ON "healthcare_locations"("slug");

-- CreateIndex
CREATE INDEX "healthcare_locations_isActive_idx" ON "healthcare_locations"("isActive");

-- CreateIndex
CREATE INDEX "healthcare_locations_city_state_idx" ON "healthcare_locations"("city", "state");

-- CreateIndex
CREATE INDEX "professional_locations_locationId_isActive_idx" ON "professional_locations"("locationId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "professional_locations_professionalId_locationId_key" ON "professional_locations"("professionalId", "locationId");

-- CreateIndex
CREATE INDEX "professional_availabilities_professionalId_dayOfWeek_mode_i_idx" ON "professional_availabilities"("professionalId", "dayOfWeek", "mode", "isActive");

-- CreateIndex
CREATE INDEX "professional_availabilities_professionalLocationId_idx" ON "professional_availabilities"("professionalLocationId");

-- CreateIndex
CREATE INDEX "availability_exceptions_professionalId_startAt_endAt_idx" ON "availability_exceptions"("professionalId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "availability_exceptions_locationId_startAt_endAt_idx" ON "availability_exceptions"("locationId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "availability_exceptions_createdById_idx" ON "availability_exceptions"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "training_programmes_slug_key" ON "training_programmes"("slug");

-- CreateIndex
CREATE INDEX "training_programmes_isActive_idx" ON "training_programmes"("isActive");

-- CreateIndex
CREATE INDEX "training_sessions_programmeId_status_idx" ON "training_sessions"("programmeId", "status");

-- CreateIndex
CREATE INDEX "training_sessions_locationId_idx" ON "training_sessions"("locationId");

-- CreateIndex
CREATE INDEX "training_sessions_startAt_endAt_idx" ON "training_sessions"("startAt", "endAt");

-- CreateIndex
CREATE UNIQUE INDEX "training_registrations_reference_key" ON "training_registrations"("reference");

-- CreateIndex
CREATE INDEX "training_registrations_sessionId_status_idx" ON "training_registrations"("sessionId", "status");

-- CreateIndex
CREATE INDEX "training_registrations_email_idx" ON "training_registrations"("email");

-- CreateIndex
CREATE INDEX "training_registrations_phone_idx" ON "training_registrations"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "training_waitlist_entries_registrationId_key" ON "training_waitlist_entries"("registrationId");

-- CreateIndex
CREATE INDEX "training_waitlist_entries_status_position_idx" ON "training_waitlist_entries"("status", "position");

-- CreateIndex
CREATE INDEX "training_waitlist_entries_offerExpiresAt_idx" ON "training_waitlist_entries"("offerExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "training_attendance_registrationId_key" ON "training_attendance"("registrationId");

-- CreateIndex
CREATE INDEX "training_attendance_markedById_idx" ON "training_attendance"("markedById");

-- CreateIndex
CREATE UNIQUE INDEX "health_resource_categories_slug_key" ON "health_resource_categories"("slug");

-- CreateIndex
CREATE INDEX "health_resource_categories_isActive_sortOrder_idx" ON "health_resource_categories"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "health_resources_slug_key" ON "health_resources"("slug");

-- CreateIndex
CREATE INDEX "health_resources_categoryId_status_idx" ON "health_resources"("categoryId", "status");

-- CreateIndex
CREATE INDEX "health_resources_status_publishedAt_idx" ON "health_resources"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "health_resources_createdById_idx" ON "health_resources"("createdById");

-- CreateIndex
CREATE INDEX "health_resources_reviewedById_idx" ON "health_resources"("reviewedById");

-- CreateIndex
CREATE INDEX "health_resource_versions_createdById_idx" ON "health_resource_versions"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "health_resource_versions_resourceId_versionNumber_key" ON "health_resource_versions"("resourceId", "versionNumber");

-- CreateIndex
CREATE INDEX "content_review_history_versionId_createdAt_idx" ON "content_review_history"("versionId", "createdAt");

-- CreateIndex
CREATE INDEX "content_review_history_reviewerId_idx" ON "content_review_history"("reviewerId");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storageKey_key" ON "media_assets"("storageKey");

-- CreateIndex
CREATE INDEX "media_assets_visibility_idx" ON "media_assets"("visibility");

-- CreateIndex
CREATE INDEX "media_assets_uploadedById_idx" ON "media_assets"("uploadedById");

-- CreateIndex
CREATE INDEX "health_resource_media_resourceId_role_sortOrder_idx" ON "health_resource_media"("resourceId", "role", "sortOrder");

-- CreateIndex
CREATE INDEX "health_resource_media_mediaId_idx" ON "health_resource_media"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "health_resource_media_resourceId_mediaId_role_key" ON "health_resource_media"("resourceId", "mediaId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_reference_key" ON "appointments"("reference");

-- CreateIndex
CREATE INDEX "appointments_status_createdAt_idx" ON "appointments"("status", "createdAt");

-- CreateIndex
CREATE INDEX "appointments_ownerAdminId_status_idx" ON "appointments"("ownerAdminId", "status");

-- CreateIndex
CREATE INDEX "appointments_serviceId_idx" ON "appointments"("serviceId");

-- CreateIndex
CREATE INDEX "appointments_professionalId_idx" ON "appointments"("professionalId");

-- CreateIndex
CREATE INDEX "appointments_locationId_idx" ON "appointments"("locationId");

-- CreateIndex
CREATE INDEX "appointments_preferredStartAt_idx" ON "appointments"("preferredStartAt");

-- CreateIndex
CREATE INDEX "appointments_source_idx" ON "appointments"("source");

-- CreateIndex
CREATE INDEX "appointment_proposals_appointmentId_status_idx" ON "appointment_proposals"("appointmentId", "status");

-- CreateIndex
CREATE INDEX "appointment_proposals_professionalId_startAt_endAt_idx" ON "appointment_proposals"("professionalId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "appointment_proposals_expiresAt_idx" ON "appointment_proposals"("expiresAt");

-- CreateIndex
CREATE INDEX "appointment_proposals_createdById_idx" ON "appointment_proposals"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_response_tokens_tokenHash_key" ON "appointment_response_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "appointment_response_tokens_proposalId_idx" ON "appointment_response_tokens"("proposalId");

-- CreateIndex
CREATE INDEX "appointment_response_tokens_expiresAt_idx" ON "appointment_response_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "appointment_reservations_professionalId_reservedStartAt_res_idx" ON "appointment_reservations"("professionalId", "reservedStartAt", "reservedEndAt", "status");

-- CreateIndex
CREATE INDEX "appointment_reservations_appointmentId_status_idx" ON "appointment_reservations"("appointmentId", "status");

-- CreateIndex
CREATE INDEX "appointment_reservations_proposalId_idx" ON "appointment_reservations"("proposalId");

-- CreateIndex
CREATE INDEX "appointment_reservations_expiresAt_idx" ON "appointment_reservations"("expiresAt");

-- CreateIndex
CREATE INDEX "appointment_status_history_appointmentId_createdAt_idx" ON "appointment_status_history"("appointmentId", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_status_history_changedById_idx" ON "appointment_status_history"("changedById");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_appointmentId_createdAt_idx" ON "appointment_assignment_history"("appointmentId", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_assignmentType_createdAt_idx" ON "appointment_assignment_history"("assignmentType", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_previousAdminId_idx" ON "appointment_assignment_history"("previousAdminId");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_newAdminId_idx" ON "appointment_assignment_history"("newAdminId");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_previousProfessionalId_idx" ON "appointment_assignment_history"("previousProfessionalId");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_newProfessionalId_idx" ON "appointment_assignment_history"("newProfessionalId");

-- CreateIndex
CREATE INDEX "appointment_assignment_history_changedById_idx" ON "appointment_assignment_history"("changedById");

-- CreateIndex
CREATE INDEX "appointment_contact_history_appointmentId_createdAt_idx" ON "appointment_contact_history"("appointmentId", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_contact_history_changedById_idx" ON "appointment_contact_history"("changedById");

-- CreateIndex
CREATE INDEX "appointment_communications_appointmentId_createdAt_idx" ON "appointment_communications"("appointmentId", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_communications_channel_direction_idx" ON "appointment_communications"("channel", "direction");

-- CreateIndex
CREATE INDEX "appointment_communications_recordedById_idx" ON "appointment_communications"("recordedById");

-- CreateIndex
CREATE UNIQUE INDEX "notification_outbox_idempotencyKey_key" ON "notification_outbox"("idempotencyKey");

-- CreateIndex
CREATE INDEX "notification_outbox_status_scheduledAt_idx" ON "notification_outbox"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "notification_outbox_appointmentId_idx" ON "notification_outbox"("appointmentId");

-- CreateIndex
CREATE INDEX "notification_outbox_trainingRegistrationId_idx" ON "notification_outbox"("trainingRegistrationId");

-- CreateIndex
CREATE INDEX "notification_attempts_outboxId_attemptedAt_idx" ON "notification_attempts"("outboxId", "attemptedAt");

-- CreateIndex
CREATE INDEX "notification_attempts_status_attemptedAt_idx" ON "notification_attempts"("status", "attemptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "notification_attempts_outboxId_attemptNumber_key" ON "notification_attempts"("outboxId", "attemptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "enquiries_reference_key" ON "enquiries"("reference");

-- CreateIndex
CREATE INDEX "enquiries_status_createdAt_idx" ON "enquiries"("status", "createdAt");

-- CreateIndex
CREATE INDEX "enquiries_assignedToId_status_idx" ON "enquiries"("assignedToId", "status");

-- CreateIndex
CREATE INDEX "enquiries_email_idx" ON "enquiries"("email");

-- CreateIndex
CREATE INDEX "follow_up_tasks_status_dueAt_idx" ON "follow_up_tasks"("status", "dueAt");

-- CreateIndex
CREATE INDEX "follow_up_tasks_assignedToId_status_idx" ON "follow_up_tasks"("assignedToId", "status");

-- CreateIndex
CREATE INDEX "follow_up_tasks_appointmentId_idx" ON "follow_up_tasks"("appointmentId");

-- CreateIndex
CREATE INDEX "follow_up_tasks_enquiryId_idx" ON "follow_up_tasks"("enquiryId");

-- CreateIndex
CREATE INDEX "follow_up_tasks_trainingRegistrationId_idx" ON "follow_up_tasks"("trainingRegistrationId");

-- CreateIndex
CREATE INDEX "follow_up_tasks_createdById_idx" ON "follow_up_tasks"("createdById");

-- AddForeignKey
ALTER TABLE "professional_credentials" ADD CONSTRAINT "professional_credentials_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credential_verifications" ADD CONSTRAINT "credential_verifications_credentialId_fkey" FOREIGN KEY ("credentialId") REFERENCES "professional_credentials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credential_verifications" ADD CONSTRAINT "credential_verifications_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_credential_documents" ADD CONSTRAINT "professional_credential_documents_credentialId_fkey" FOREIGN KEY ("credentialId") REFERENCES "professional_credentials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_credential_documents" ADD CONSTRAINT "professional_credential_documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_credential_documents" ADD CONSTRAINT "professional_credential_documents_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credential_document_reviews" ADD CONSTRAINT "credential_document_reviews_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "professional_credential_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credential_document_reviews" ADD CONSTRAINT "credential_document_reviews_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "healthcare_services" ADD CONSTRAINT "healthcare_services_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "healthcare_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "healthcare_services" ADD CONSTRAINT "healthcare_services_eligibilityApprovedById_fkey" FOREIGN KEY ("eligibilityApprovedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_appointment_modes" ADD CONSTRAINT "service_appointment_modes_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "healthcare_services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_services" ADD CONSTRAINT "professional_services_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_services" ADD CONSTRAINT "professional_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "healthcare_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_service_modes" ADD CONSTRAINT "professional_service_modes_professionalServiceId_fkey" FOREIGN KEY ("professionalServiceId") REFERENCES "professional_services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_credential_requirement_groups" ADD CONSTRAINT "service_credential_requirement_groups_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "healthcare_services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_credential_requirements" ADD CONSTRAINT "service_credential_requirements_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "service_credential_requirement_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_locations" ADD CONSTRAINT "professional_locations_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_locations" ADD CONSTRAINT "professional_locations_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "healthcare_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_availabilities" ADD CONSTRAINT "professional_availabilities_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_availabilities" ADD CONSTRAINT "professional_availabilities_professionalLocationId_fkey" FOREIGN KEY ("professionalLocationId") REFERENCES "professional_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "healthcare_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "training_programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_sessions" ADD CONSTRAINT "training_sessions_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "healthcare_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_registrations" ADD CONSTRAINT "training_registrations_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "training_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_waitlist_entries" ADD CONSTRAINT "training_waitlist_entries_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "training_registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendance" ADD CONSTRAINT "training_attendance_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "training_registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendance" ADD CONSTRAINT "training_attendance_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resources" ADD CONSTRAINT "health_resources_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "health_resource_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resources" ADD CONSTRAINT "health_resources_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resources" ADD CONSTRAINT "health_resources_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resource_versions" ADD CONSTRAINT "health_resource_versions_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "health_resources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resource_versions" ADD CONSTRAINT "health_resource_versions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_review_history" ADD CONSTRAINT "content_review_history_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "health_resource_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_review_history" ADD CONSTRAINT "content_review_history_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resource_media" ADD CONSTRAINT "health_resource_media_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "health_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_resource_media" ADD CONSTRAINT "health_resource_media_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "healthcare_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "healthcare_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_ownerAdminId_fkey" FOREIGN KEY ("ownerAdminId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_proposals" ADD CONSTRAINT "appointment_proposals_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_proposals" ADD CONSTRAINT "appointment_proposals_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_proposals" ADD CONSTRAINT "appointment_proposals_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "healthcare_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_proposals" ADD CONSTRAINT "appointment_proposals_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_response_tokens" ADD CONSTRAINT "appointment_response_tokens_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "appointment_proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_reservations" ADD CONSTRAINT "appointment_reservations_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_reservations" ADD CONSTRAINT "appointment_reservations_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "appointment_proposals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_reservations" ADD CONSTRAINT "appointment_reservations_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "healthcare_professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_status_history" ADD CONSTRAINT "appointment_status_history_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_status_history" ADD CONSTRAINT "appointment_status_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_previousAdminId_fkey" FOREIGN KEY ("previousAdminId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_newAdminId_fkey" FOREIGN KEY ("newAdminId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_previousProfessionalId_fkey" FOREIGN KEY ("previousProfessionalId") REFERENCES "healthcare_professionals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_newProfessionalId_fkey" FOREIGN KEY ("newProfessionalId") REFERENCES "healthcare_professionals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_assignment_history" ADD CONSTRAINT "appointment_assignment_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_contact_history" ADD CONSTRAINT "appointment_contact_history_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_contact_history" ADD CONSTRAINT "appointment_contact_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_communications" ADD CONSTRAINT "appointment_communications_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_communications" ADD CONSTRAINT "appointment_communications_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_outbox" ADD CONSTRAINT "notification_outbox_trainingRegistrationId_fkey" FOREIGN KEY ("trainingRegistrationId") REFERENCES "training_registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_attempts" ADD CONSTRAINT "notification_attempts_outboxId_fkey" FOREIGN KEY ("outboxId") REFERENCES "notification_outbox"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "enquiries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_trainingRegistrationId_fkey" FOREIGN KEY ("trainingRegistrationId") REFERENCES "training_registrations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follow_up_tasks" ADD CONSTRAINT "follow_up_tasks_completedById_fkey" FOREIGN KEY ("completedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
