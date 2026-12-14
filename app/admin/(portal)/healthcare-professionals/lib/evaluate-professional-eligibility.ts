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

function isFutureDate(value: Date | string | null, currentDate: Date): boolean {
  if (!value) {
    return false;
  }
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  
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

function isExpired(value: Date | string | null, currentDate: Date): boolean {
  if (!value) {
    return false;
  }
  
  const date = new Date(value);
  
  if (Number.isNaN(date.getTime())) {
    return true;
  }
  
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

function credentialMatchesRequirement(
  credential: ProfessionalCredential,
  requirement: ServiceCredentialRequirement,
  currentDate: Date,
): boolean {
  if (credential.verificationStatus !== "VERIFIED") {
    return false;
  }
  
  if (
    normalizeValue(credential.credentialType) !==
    normalizeValue(requirement.credentialType)
  ) {
    return false;
  }
  
  if (
    requirement.credentialName &&
    normalizeValue(credential.credentialName) !==
      normalizeValue(requirement.credentialName)
  ) {
    return false;
  }

  if (
    requirement.issuingBody &&
    normalizeValue(credential.issuingBody) !==
      normalizeValue(requirement.issuingBody)
  ) {
    return false;
  }

  if (isExpired(credential.expiryDate, currentDate)) {
    return false;
  }

  if (isFutureDate(credential.issueDate, currentDate)) {
    return false;
  }

  return true;
}

function evaluateCredentialRequirements(
  credentials: ProfessionalCredential[],
  groups: ServiceCredentialRequirementGroup[],
  currentDate: Date,
): string[] {
  const reasons: string[] = [];

  for (const group of groups) {
    const requirements = group.requirements;

    if (requirements.length === 0) {
      reasons.push(
        `The credential requirement group "${group.name}" has no requirements configured.`,
      );

      continue;
    }

    const matchedRequirements = requirements.filter((requirement) =>
      credentials.some((credential) =>
        credentialMatchesRequirement(credential, requirement, currentDate),
      ),
    );

    const groupPassed =
      group.matchMode === "ALL_OF"
        ? matchedRequirements.length === requirements.length
        : matchedRequirements.length > 0;

    if (groupPassed) {
      continue;
    }

    if (group.matchMode === "ALL_OF") {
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

  if (professional.profileStatus !== "APPROVED") {
    reasons.push("The professional's profile has not been approved.");
  }

  if (professional.operationalStatus !== "ACTIVE") {
    reasons.push("The professional is not operationally active.");
  }

  if (service.eligibilityStatus !== "APPROVED") {
    reasons.push("The healthcare service has not been approved.");
  }

  if (!service.isActive) {
    reasons.push("The healthcare service is not active.");
  }

  if (!service.acceptsAppointments) {
    reasons.push("The healthcare service is not accepting appointments.");
  }

  if (!service.category.isActive) {
    reasons.push("The healthcare service category is not active.");
  }

  if (!assignment.isActive) {
    reasons.push("The professional's service assignment is inactive.");
  }

  const professionalModes = new Set(assignment.modes.map((item) => item.mode));

  const serviceModes = new Set(
    service.appointmentModes.map((item) => item.mode),
  );

  if (professionalModes.size === 0) {
    reasons.push(
      "The professional has no appointment modes assigned to this service.",
    );
  } else {
    const unsupportedModes = [...professionalModes].filter(
      (mode) => !serviceModes.has(mode),
    );

    if (unsupportedModes.length > 0) {
      reasons.push(
        `The professional has appointment modes not supported by the service: ${unsupportedModes.join(", ")}.`,
      );
    }
  }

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
