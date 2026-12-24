import { describe, expect, it } from "vitest";

import { evaluateProfessionalEligibility } from "@/app/admin/(portal)/healthcare-professionals/lib/evaluate-professional-eligibility";

// Use a fixed date so date-dependent tests produce consistent results.
const currentDate = new Date("2026-12-23T00:00:00.000Z");

// Derive the helper's types from the evaluator itself.
// This keeps our test data aligned with the evaluator's expected input.
type EligibilityInput = Parameters<typeof evaluateProfessionalEligibility>[0];

// Valid baseline professional.
const validProfessional: EligibilityInput["professional"] = {
  profileStatus: "APPROVED",
  operationalStatus: "ACTIVE",
  credentials: [],
};

// Valid baseline healthcare service.
const validService: EligibilityInput["service"] = {
  eligibilityStatus: "APPROVED",
  isActive: true,
  acceptsAppointments: true,
  category: {
    isActive: true,
  },
  appointmentModes: [{ mode: "VIRTUAL" }],
  credentialRequirementGroups: [],
};

// Valid baseline professional-service assignment.
const validAssignment: EligibilityInput["assignment"] = {
  isActive: true,
  modes: [{ mode: "VIRTUAL" }],
};

// A verified medical licence that can satisfy a matching service requirement.
const validCredential: EligibilityInput["professional"]["credentials"][number] =
  {
    credentialName: "Medical Practice Licence",
    credentialType: "MEDICAL_LICENSE",
    issuingBody: "Medical Council",
    issueDate: "2024-01-15",
    expiryDate: "2027-01-15",
    verificationStatus: "VERIFIED",
  };

// A second verified credential for testing groups with multiple requirements.
const secondValidCredential: EligibilityInput["professional"]["credentials"][number] =
  {
    credentialName: "Advanced Clinical Certificate",
    credentialType: "CLINICAL_CERTIFICATE",
    issuingBody: "Clinical Training Board",
    issueDate: "2024-06-01",
    expiryDate: "2027-06-01",
    verificationStatus: "VERIFIED",
  };

// A service requirement specifying the exact credential type,
// name and issuing body expected from the professional.
const validRequirement: EligibilityInput["service"]["credentialRequirementGroups"][number]["requirements"][number] =
  {
    credentialType: "MEDICAL_LICENSE",
    credentialName: "Medical Practice Licence",
    issuingBody: "Medical Council",
  };

// A second requirement that expects a different credential.
const secondValidRequirement: EligibilityInput["service"]["credentialRequirementGroups"][number]["requirements"][number] =
  {
    credentialType: "CLINICAL_CERTIFICATE",
    credentialName: "Advanced Clinical Certificate",
    issuingBody: "Clinical Training Board",
  };

// Helper function that creates a credential requirement group.
// The default is ALL_OF, meaning every requirement in the group
// must be satisfied.
function createRequirementGroup(
  requirements: EligibilityInput["service"]["credentialRequirementGroups"][number]["requirements"],
  matchMode: "ALL_OF" | "ANY_OF" = "ALL_OF",
): EligibilityInput["service"]["credentialRequirementGroups"][number] {
  return {
    name: "Professional Licence Requirements",
    matchMode,
    requirements,
  };
}

// Shared helper for evaluating eligibility.
//
// Each test starts with valid baseline data and overrides only
// the properties needed to test a particular condition.
function evaluateEligibility(
  overrides: {
    professional?: Partial<EligibilityInput["professional"]>;
    service?: Partial<EligibilityInput["service"]>;
    assignment?: Partial<EligibilityInput["assignment"]>;
  } = {},
) {
  return evaluateProfessionalEligibility({
    professional: {
      ...validProfessional,
      ...overrides.professional,
    },
    service: {
      ...validService,
      ...overrides.service,
    },
    assignment: {
      ...validAssignment,
      ...overrides.assignment,
    },
    currentDate,
  });
}

describe("evaluateProfessionalEligibility", () => {
  // BASELINE TEST

  it("returns eligible when all requirements are satisfied", () => {
    const result = evaluateEligibility();

    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  // PROFESSIONAL STATUS TESTS

  it("rejects a professional whose profile is not approved", () => {
    const result = evaluateEligibility({
      professional: { profileStatus: "PENDING_REVIEW" },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The professional's profile has not been approved.",
    );
  });

  it("rejects a professional who is not operationally active", () => {
    const result = evaluateEligibility({
      professional: { operationalStatus: "INACTIVE" },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The professional is not operationally active.",
    );
  });

  // SERVICE STATUS TESTS

  it("rejects a service that has not been approved", () => {
    const result = evaluateEligibility({
      service: { eligibilityStatus: "PENDING_REVIEW" },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The healthcare service has not been approved.",
    );
  });

  it("rejects a service that is not accepting appointments", () => {
    const result = evaluateEligibility({
      service: { acceptsAppointments: false },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The healthcare service is not accepting appointments.",
    );
  });

  it("rejects a service whose category is inactive", () => {
    const result = evaluateEligibility({
      service: { category: { isActive: false } },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The healthcare service category is not active.",
    );
  });

  it("rejects an inactive healthcare service", () => {
    const result = evaluateEligibility({
      service: { isActive: false },
    });

    // An inactive service must not be eligible for new professional assignments,
    // even if it was previously approved and accepts appointments.
    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The healthcare service is not active.",
    );
  });

  // PROFESSIONAL-SERVICE ASSIGNMENT TESTS

  it("rejects an inactive professional-service assignment", () => {
    const result = evaluateEligibility({
      assignment: { isActive: false },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The professional's service assignment is inactive.",
    );
  });

  // APPOINTMENT MODE TESTS

  it("rejects an assignment with no appointment modes", () => {
    const result = evaluateEligibility({
      assignment: { modes: [] },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The professional has no appointment modes assigned to this service.",
    );
  });

  it("rejects appointment modes that the service does not support", () => {
    const result = evaluateEligibility({
      assignment: {
        modes: [{ mode: "VIRTUAL" }, { mode: "HOME_VISIT" }],
      },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      "The professional has appointment modes not supported by the service: HOME_VISIT.",
    );
  });

  it("accepts multiple appointment modes when all are supported by the service", () => {
    const result = evaluateEligibility({
      service: {
        appointmentModes: [{ mode: "VIRTUAL" }, { mode: "HOME_VISIT" }],
      },
      assignment: {
        modes: [{ mode: "VIRTUAL" }, { mode: "HOME_VISIT" }],
      },
    });

    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  // CREDENTIAL VERIFICATION AND MATCHING TESTS

  it("accepts a verified credential that satisfies the service requirement", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [validCredential],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // A verified credential with matching details should satisfy the requirement.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("rejects a credential that has not been verified", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            verificationStatus: "PENDING",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // Uploaded or pending credentials must not qualify a professional.
    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      'The professional does not meet all credential requirements in "Professional Licence Requirements": Medical Practice Licence.',
    );
  });

  it("rejects a verified credential with the wrong credential type", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            credentialType: "TRAINING_CERTIFICATE",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // Verification alone is insufficient when the credential type is wrong.
    expect(result.isEligible).toBe(false);
  });

  it("rejects a credential with a different required credential name", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            credentialName: "Nursing Practice Licence",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // When a name is specified, the professional's credential must match it.
    expect(result.isEligible).toBe(false);
  });

  it("rejects a credential from a different issuing body", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            issuingBody: "Different Medical Council",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // The issuing organisation is part of the matching requirement.
    expect(result.isEligible).toBe(false);
  });

  it("matches credential details without case or surrounding-space differences", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            credentialName: "  MEDICAL PRACTICE LICENCE  ",
            credentialType: " medical_license ",
            issuingBody: " MEDICAL COUNCIL ",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // The evaluator normalises values before comparing them.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  // CREDENTIAL REQUIREMENT GROUP TESTS

  it("accepts an ALL_OF group when every requirement is satisfied", () => {
    const result = evaluateEligibility({
      professional: {
        // The professional has both credentials required by the group.
        credentials: [validCredential, secondValidCredential],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup(
            [validRequirement, secondValidRequirement],
            "ALL_OF",
          ),
        ],
      },
    });

    // ALL_OF means every configured requirement must have a matching credential.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("rejects an ALL_OF group when one requirement is missing", () => {
    const result = evaluateEligibility({
      professional: {
        // Only the first credential is available; the second is missing.
        credentials: [validCredential],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup(
            [validRequirement, secondValidRequirement],
            "ALL_OF",
          ),
        ],
      },
    });

    expect(result.isEligible).toBe(false);

    // The reason should identify the specific missing requirement.
    expect(result.reasons).toContain(
      'The professional does not meet all credential requirements in "Professional Licence Requirements": Advanced Clinical Certificate.',
    );
  });

  it("accepts an ANY_OF group when at least one requirement is satisfied", () => {
    const result = evaluateEligibility({
      professional: {
        // The first credential matches, so the second is not necessary.
        credentials: [validCredential],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup(
            [validRequirement, secondValidRequirement],
            "ANY_OF",
          ),
        ],
      },
    });

    // ANY_OF means one or more matching credentials are sufficient.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("rejects an ANY_OF group when none of its requirements are satisfied", () => {
    const result = evaluateEligibility({
      professional: {
        // This credential matches neither requirement in the group.
        credentials: [
          {
            ...validCredential,
            credentialType: "TRAINING_CERTIFICATE",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup(
            [validRequirement, secondValidRequirement],
            "ANY_OF",
          ),
        ],
      },
    });

    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      'The professional does not meet any of the credential requirements in "Professional Licence Requirements".',
    );
  });

  it("requires every configured group to pass", () => {
    const result = evaluateEligibility({
      professional: {
        // This credential satisfies the first group but not the second.
        credentials: [validCredential],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement], "ALL_OF"),
          createRequirementGroup([secondValidRequirement], "ALL_OF"),
        ],
      },
    });

    // Passing one group does not compensate for failing another group.
    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      'The professional does not meet all credential requirements in "Professional Licence Requirements": Advanced Clinical Certificate.',
    );
  });

  it("rejects an empty credential requirement group", () => {
    const result = evaluateEligibility({
      service: {
        credentialRequirementGroups: [createRequirementGroup([], "ALL_OF")],
      },
    });

    // An empty group is likely a configuration mistake and must not silently pass.
    expect(result.isEligible).toBe(false);
    expect(result.reasons).toContain(
      'The credential requirement group "Professional Licence Requirements" has no requirements configured.',
    );
  });

  // CREDENTIAL DATE VALIDATION TESTS

  it("rejects an expired credential", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            expiryDate: "2026-12-22",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // A credential that expired before the current date cannot satisfy a requirement.
    expect(result.isEligible).toBe(false);
  });

  it("accepts a credential that expires on the current date", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            expiryDate: "2026-12-23",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // Expiry on the current calendar day is still considered valid.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("rejects a credential issued in the future", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            issueDate: "2026-12-24",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // A credential cannot qualify before its issue date.
    expect(result.isEligible).toBe(false);
  });

  it("accepts a credential issued on the current date", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            issueDate: "2026-12-23",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // Issue date equal to the current calendar day is valid.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("accepts a credential when issue and expiry dates are not provided", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            issueDate: null,
            expiryDate: null,
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // Missing dates are treated as no date restriction by the current evaluator.
    expect(result).toEqual({
      isEligible: true,
      reasons: [],
    });
  });

  it("rejects a credential with an invalid expiry date", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            expiryDate: "not-a-valid-date",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // An invalid expiry date must not allow an unverified validity period.
    expect(result.isEligible).toBe(false);
  });

  it("rejects a credential with an invalid issue date", () => {
    const result = evaluateEligibility({
      professional: {
        credentials: [
          {
            ...validCredential,
            issueDate: "not-a-valid-date",
          },
        ],
      },
      service: {
        credentialRequirementGroups: [
          createRequirementGroup([validRequirement]),
        ],
      },
    });

    // An invalid issue date must not be treated as proof that the credential was issued.
    expect(result.isEligible).toBe(false);
  });

  // CREDENTIAL STATUS TESTS

  it.each(["REJECTED", "REVOKED", "SUSPENDED"] as const)(
    "rejects a credential with %s status",
    (verificationStatus) => {
      const result = evaluateEligibility({
        professional: {
          credentials: [
            {
              ...validCredential,
              verificationStatus,
            },
          ],
        },
        service: {
          credentialRequirementGroups: [
            createRequirementGroup([validRequirement]),
          ],
        },
      });

      // Credentials that are rejected, revoked or suspended cannot satisfy
      // a service requirement, even if their other details match.
      expect(result.isEligible).toBe(false);
      expect(result.reasons).toContain(
        'The professional does not meet all credential requirements in "Professional Licence Requirements": Medical Practice Licence.',
      );
    },
  );
});