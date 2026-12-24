type CredentialStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "REVOKED"
  | "SUSPENDED";

type EligibilityMatchMode = "ALL_OF" | "ANY_OF";

interface ProfessionalCredential {
  credentialName: string;
  credentialType: string;
  issuingBody: string;
  issueDate: Date | string | null;
  expiryDate: Date | string | null;
  verificationStatus: CredentialStatus;
}

interface ProfessionalServiceMode {
  mode: string;
}

interface ServiceAppointmentMode {
  mode: string;
}

interface ServiceCredentialRequirement {
  credentialType: string;
  credentialName: string | null;
  issuingBody: string | null;
}

interface ServiceCredentialRequirementGroup {
  name: string;
  matchMode: EligibilityMatchMode;
  requirements: ServiceCredentialRequirement[];
}

interface EligibilityProfessional {
  profileStatus: string;
  operationalStatus: string;
  credentials: ProfessionalCredential[];
}

interface EligibilityService {
  eligibilityStatus: string;
  isActive: boolean;
  acceptsAppointments: boolean;
  category: {
    isActive: boolean;
  };
  appointmentModes: ServiceAppointmentMode[];
  credentialRequirementGroups: ServiceCredentialRequirementGroup[];
}

interface EligibilityAssignment {
  isActive: boolean;
  modes: ProfessionalServiceMode[];
}

interface EvaluateProfessionalEligibilityInput {
  professional: EligibilityProfessional;
  service: EligibilityService;
  assignment: EligibilityAssignment;
  currentDate?: Date;
}

interface ProfessionalEligibilityResult {
  isEligible: boolean;
  reasons: string[];
}

function normalizeValue(value: string): string {
  return value.trim().toLowerCase();
}

// Rejects an issue date if it is invalid or later than the current date.
function isInvalidOrFutureDate(
  value: Date | string | null,
  currentDate: Date,
): boolean {
  // A missing issue date is allowed because it is optional.
  if (!value) {
    return false;
  }

  const date = new Date(value);

  // An invalid issue date must not be accepted.
  if (Number.isNaN(date.getTime())) {
    return true;
  }

  // Compare calendar dates rather than exact times.
  // This allows credentials issued today to remain valid today.
  const dateOnly = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );

  const currentDateOnly = Date.UTC(
    currentDate.getUTCFullYear(),
    currentDate.getUTCMonth(),
    currentDate.getUTCDate(),
  );

  return dateOnly > currentDateOnly;
}

// Determines whether a credential has expired.
function isExpired(value: Date | string | null, currentDate: Date): boolean {
  // A missing expiry date means there is no expiry restriction.
  if (!value) {
    return false;
  }

  const date = new Date(value);

  // An invalid expiry date must not be accepted.
  if (Number.isNaN(date.getTime())) {
    return true;
  }

  // Compare calendar dates so a credential remains valid
  // throughout its expiry date.
  const expiryDateOnly = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );

  const currentDateOnly = Date.UTC(
    currentDate.getUTCFullYear(),
    currentDate.getUTCMonth(),
    currentDate.getUTCDate(),
  );

  return expiryDateOnly < currentDateOnly;
}

// Checks whether a professional's credential satisfies one service requirement.
function credentialMatchesRequirement(
  credential: ProfessionalCredential,
  requirement: ServiceCredentialRequirement,
  currentDate: Date,
): boolean {
  // Only credentials verified by authorised staff can qualify.
  if (credential.verificationStatus !== "VERIFIED") {
    return false;
  }

  // Credential types must match.
  if (
    normalizeValue(credential.credentialType) !==
    normalizeValue(requirement.credentialType)
  ) {
    return false;
  }

  // Match the credential name when the service specifies one.
  if (
    requirement.credentialName &&
    normalizeValue(credential.credentialName) !==
      normalizeValue(requirement.credentialName)
  ) {
    return false;
  }

  // Match the issuing body when the service specifies one.
  if (
    requirement.issuingBody &&
    normalizeValue(credential.issuingBody) !==
      normalizeValue(requirement.issuingBody)
  ) {
    return false;
  }

  // Expired credentials cannot satisfy a requirement.
  if (isExpired(credential.expiryDate, currentDate)) {
    return false;
  }

  // Invalid or future issue dates cannot satisfy a requirement.
  if (isInvalidOrFutureDate(credential.issueDate, currentDate)) {
    return false;
  }

  return true;
}

// Evaluates all credential requirement groups configured for a service.
function evaluateCredentialRequirements(
  credentials: ProfessionalCredential[],
  groups: ServiceCredentialRequirementGroup[],
  currentDate: Date,
): string[] {
  const reasons: string[] = [];

  for (const group of groups) {
    const requirements = group.requirements;

    // An empty group indicates incomplete service configuration.
    if (requirements.length === 0) {
      reasons.push(
        `The credential requirement group "${group.name}" has no requirements configured.`,
      );

      continue;
    }

    // Find every requirement that has at least one matching credential.
    const matchedRequirements = requirements.filter((requirement) =>
      credentials.some((credential) =>
        credentialMatchesRequirement(credential, requirement, currentDate),
      ),
    );

    // ALL_OF requires every requirement to match.
    // ANY_OF requires at least one requirement to match.
    const groupPassed =
      group.matchMode === "ALL_OF"
        ? matchedRequirements.length === requirements.length
        : matchedRequirements.length > 0;

    if (groupPassed) {
      continue;
    }

    if (group.matchMode === "ALL_OF") {
      // Identify exactly which requirements are still missing.
      const missingRequirements = requirements.filter(
        (requirement) =>
          !credentials.some((credential) =>
            credentialMatchesRequirement(credential, requirement, currentDate),
          ),
      );

      reasons.push(
        `The professional does not meet all credential requirements in "${group.name}": ${missingRequirements
          .map(
            (requirement) =>
              requirement.credentialName || requirement.credentialType,
          )
          .join(", ")}.`,
      );
    } else {
      reasons.push(
        `The professional does not meet any of the credential requirements in "${group.name}".`,
      );
    }
  }

  return reasons;
}

export function evaluateProfessionalEligibility({
  professional,
  service,
  assignment,
  currentDate = new Date(),
}: EvaluateProfessionalEligibilityInput): ProfessionalEligibilityResult {
  const reasons: string[] = [];

  // Check whether the professional has been approved.
  if (professional.profileStatus !== "APPROVED") {
    reasons.push("The professional's profile has not been approved.");
  }

  // Check whether the professional is operationally active.
  if (professional.operationalStatus !== "ACTIVE") {
    reasons.push("The professional is not operationally active.");
  }

  // Check whether the service has passed its eligibility review.
  if (service.eligibilityStatus !== "APPROVED") {
    reasons.push("The healthcare service has not been approved.");
  }

  // Check whether the healthcare service is currently active.
  if (!service.isActive) {
    reasons.push("The healthcare service is not active.");
  }

  // Check whether the service currently accepts appointments.
  if (!service.acceptsAppointments) {
    reasons.push("The healthcare service is not accepting appointments.");
  }

  // The service category must also be active.
  if (!service.category.isActive) {
    reasons.push("The healthcare service category is not active.");
  }

  // The professional must have an active assignment to this service.
  if (!assignment.isActive) {
    reasons.push("The professional's service assignment is inactive.");
  }

  // Collect the appointment modes assigned to the professional.
  const professionalModes = new Set(assignment.modes.map((item) => item.mode));

  // Collect the appointment modes supported by the service.
  const serviceModes = new Set(
    service.appointmentModes.map((item) => item.mode),
  );

  if (professionalModes.size === 0) {
    reasons.push(
      "The professional has no appointment modes assigned to this service.",
    );
  } else {
    // Every assigned mode must also be supported by the service.
    const unsupportedModes = [...professionalModes].filter(
      (mode) => !serviceModes.has(mode),
    );

    if (unsupportedModes.length > 0) {
      reasons.push(
        `The professional has appointment modes not supported by the service: ${unsupportedModes.join(", ")}.`,
      );
    }
  }

  // Evaluate the professional's credentials against all service requirements.
  reasons.push(
    ...evaluateCredentialRequirements(
      professional.credentials,
      service.credentialRequirementGroups,
      currentDate,
    ),
  );

  return {
    isEligible: reasons.length === 0,
    reasons,
  };
}
