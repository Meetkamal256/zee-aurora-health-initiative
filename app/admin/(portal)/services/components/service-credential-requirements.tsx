"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  createHealthcareServiceCredentialRequirementGroup,
  updateHealthcareServiceCredentialRequirementGroup,
  deleteHealthcareServiceCredentialRequirementGroup,
  createHealthcareServiceCredentialRequirement,
  updateHealthcareServiceCredentialRequirement,
  deleteHealthcareServiceCredentialRequirement,
} from "../actions/manage-healthcare-service-credential-requirements";

type MatchMode = "ALL_OF" | "ANY_OF";

type CredentialType =
  | "DEGREE"
  | "PROFESSIONAL_LICENSE"
  | "SPECIALIST_CERTIFICATION"
  | "TRAINING_CERTIFICATE"
  | "OTHER";

type CredentialRequirement = {
  id: string;
  credentialType: CredentialType;
  credentialName: string | null;
  issuingBody: string | null;
};

type CredentialRequirementGroup = {
  id: string;
  name: string;
  description: string | null;
  matchMode: MatchMode;
  requirements: CredentialRequirement[];
};

type ServiceCredentialRequirementsProps = {
  serviceId: string;
  initialGroups?: CredentialRequirementGroup[] | null;
  canManageRequirements: boolean;
};

type NewRequirementInput = {
  credentialType: CredentialType;
  credentialName: string;
  issuingBody: string;
};

const credentialTypeOptions: {
  value: CredentialType;
  label: string;
  description: string;
}[] = [
  {
    value: "DEGREE",
    label: "Academic degree",
    description: "University or other recognised academic qualification.",
  },
  {
    value: "PROFESSIONAL_LICENSE",
    label: "Professional licence",
    description: "A licence or registration required to practise a profession.",
  },
  {
    value: "SPECIALIST_CERTIFICATION",
    label: "Specialist certification",
    description: "A recognised qualification in a specialist area.",
  },
  {
    value: "TRAINING_CERTIFICATE",
    label: "Training certificate",
    description: "A certificate awarded after completing relevant training.",
  },
  {
    value: "OTHER",
    label: "Other qualification",
    description: "Another qualification relevant to providing this service.",
  },
];

const emptyRequirement: NewRequirementInput = {
  credentialType: "DEGREE",
  credentialName: "",
  issuingBody: "",
};

function normaliseGroups(
  groups: CredentialRequirementGroup[] | null | undefined,
): CredentialRequirementGroup[] {
  if (!Array.isArray(groups)) {
    return [];
  }

  return groups.map((group) => ({
    ...group,
    requirements: Array.isArray(group.requirements) ? group.requirements : [],
  }));
}

const inputClassName =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-1.5 block text-sm font-medium text-foreground";

function getMatchModeDescription(mode: MatchMode) {
  return mode === "ALL_OF"
    ? "The professional must possess every credential in this group."
    : "The professional only needs one of the credentials in this group.";
}

function getCredentialTypeLabel(type: CredentialType) {
  return (
    credentialTypeOptions.find((option) => option.value === type)?.label ??
    "Other qualification"
  );
}

export default function ServiceCredentialRequirements({
  serviceId,
  initialGroups,
  canManageRequirements,
}: ServiceCredentialRequirementsProps) {
  const router = useRouter();

  const [groups, setGroups] = useState<CredentialRequirementGroup[]>(() =>
    normaliseGroups(initialGroups),
  );
  const [isPending, startTransition] = useTransition();

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [newGroupMatchMode, setNewGroupMatchMode] =
    useState<MatchMode>("ALL_OF");

  const [newRequirements, setNewRequirements] = useState<
    Record<string, NewRequirementInput>
  >({});

  useEffect(() => {
    setGroups(normaliseGroups(initialGroups));
  }, [initialGroups]);

  function showResult(message: string, successful: boolean) {
    setError(successful ? "" : message);
    setSuccess(successful ? message : "");
  }

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function refreshAfterSuccess(message: string) {
    setError("");
    setSuccess(message);
    router.refresh();
  }

  function updateGroupField(
    groupId: string,
    field: "name" | "description" | "matchMode",
    value: string,
  ) {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              [field]: value,
            }
          : group,
      ),
    );
  }

  function updateRequirementField(
    groupId: string,
    requirementId: string,
    field: keyof CredentialRequirement,
    value: string,
  ) {
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              requirements: group.requirements.map((requirement) =>
                requirement.id === requirementId
                  ? {
                      ...requirement,
                      [field]: value,
                    }
                  : requirement,
              ),
            }
          : group,
      ),
    );
  }

  function updateNewRequirement(
    groupId: string,
    field: keyof NewRequirementInput,
    value: string,
  ) {
    setNewRequirements((current) => ({
      ...current,
      [groupId]: {
        ...(current[groupId] ?? emptyRequirement),
        [field]: value,
      },
    }));
  }

  // --------------------------------------------------
  // Create a requirement group
  // --------------------------------------------------

  function handleCreateGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessages();

    if (!newGroupName.trim()) {
      setError("Enter a name for this requirement group.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createHealthcareServiceCredentialRequirementGroup(
          serviceId,
          {
            name: newGroupName,
            description: newGroupDescription,
            matchMode: newGroupMatchMode,
          },
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        setNewGroupName("");
        setNewGroupDescription("");
        setNewGroupMatchMode("ALL_OF");

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to create the requirement group. Please try again.",
          false,
        );
      }
    });
  }

  // --------------------------------------------------
  // Update a requirement group
  // --------------------------------------------------

  function handleUpdateGroup(group: CredentialRequirementGroup) {
    clearMessages();

    if (!group.name.trim()) {
      setError("A requirement group must have a name.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateHealthcareServiceCredentialRequirementGroup(
          serviceId,
          group.id,
          {
            name: group.name,
            description: group.description,
            matchMode: group.matchMode,
          },
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to update the requirement group. Please try again.",
          false,
        );
      }
    });
  }

  // --------------------------------------------------
  // Delete a requirement group
  // --------------------------------------------------

  function handleDeleteGroup(group: CredentialRequirementGroup) {
    const confirmed = window.confirm(
      `Delete "${group.name}" and all ${group.requirements.length} associated credential requirement(s)? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    clearMessages();

    startTransition(async () => {
      try {
        const result = await deleteHealthcareServiceCredentialRequirementGroup(
          serviceId,
          group.id,
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to delete the requirement group. Please try again.",
          false,
        );
      }
    });
  }

  // --------------------------------------------------
  // Create an individual credential requirement
  // --------------------------------------------------

  function handleCreateRequirement(
    event: React.FormEvent<HTMLFormElement>,
    groupId: string,
  ) {
    event.preventDefault();
    clearMessages();

    const input = newRequirements[groupId] ?? emptyRequirement;

    if (!input.credentialName.trim()) {
      setError("Enter the name of the credential you want to add.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await createHealthcareServiceCredentialRequirement(
          serviceId,
          groupId,
          {
            credentialType: input.credentialType,
            credentialName: input.credentialName,
            issuingBody: input.issuingBody,
          },
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        setNewRequirements((current) => ({
          ...current,
          [groupId]: { ...emptyRequirement },
        }));

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to add the credential requirement. Please try again.",
          false,
        );
      }
    });
  }

  // --------------------------------------------------
  // Update an individual credential requirement
  // --------------------------------------------------

  function handleUpdateRequirement(
    groupId: string,
    requirement: CredentialRequirement,
  ) {
    clearMessages();

    if (!requirement.credentialName?.trim()) {
      setError("Enter a name for this credential before saving.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateHealthcareServiceCredentialRequirement(
          serviceId,
          groupId,
          requirement.id,
          {
            credentialType: requirement.credentialType,
            credentialName: requirement.credentialName,
            issuingBody: requirement.issuingBody,
          },
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to update the credential requirement. Please try again.",
          false,
        );
      }
    });
  }

  // --------------------------------------------------
  // Delete an individual credential requirement
  // --------------------------------------------------

  function handleDeleteRequirement(
    groupId: string,
    requirement: CredentialRequirement,
  ) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this credential requirement?",
    );

    if (!confirmed) {
      return;
    }

    clearMessages();

    startTransition(async () => {
      try {
        const result = await deleteHealthcareServiceCredentialRequirement(
          serviceId,
          groupId,
          requirement.id,
        );

        if (!result.success) {
          showResult(result.message, false);
          return;
        }

        refreshAfterSuccess(result.message);
      } catch {
        showResult(
          "Unable to delete the credential requirement. Please try again.",
          false,
        );
      }
    });
  }

  return (
    <section className="space-y-6 rounded-xl border border-border bg-background p-5 sm:p-6">
      {/* Section introduction */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Professional Credential Requirements
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Define the qualifications a healthcare professional must possess
              to provide this service.
            </p>
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {groups.length} {groups.length === 1 ? "group" : "groups"}
          </span>
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-medium text-foreground">
            How credential requirements work
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-sm font-semibold text-foreground">
                All requirements
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                The professional must have every credential listed in the group.
              </p>
              <p className="mt-2 text-xs font-medium text-primary">
                Example: Degree AND practising licence.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-sm font-semibold text-foreground">
                Any one requirement
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                The professional only needs one of the credentials listed in the
                group.
              </p>
              <p className="mt-2 text-xs font-medium text-primary">
                Example: Certification OR training certificate.
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            You can create multiple groups. Each group has its own matching
            rule. Choose the rule that accurately represents the qualifications
            required for this service.
          </p>
        </div>
      </div>

      {/* Feedback messages */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <span className="font-semibold">Error:</span>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground"
        >
          <span className="font-semibold">Success:</span>
          <span>{success}</span>
        </div>
      )}

      {!canManageRequirements && (
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-sm font-medium text-foreground">
            Read-only access
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            You can view the professional credential requirements for this
            service, but you do not have permission to add, edit or delete them.
          </p>
        </div>
      )}

      {/* Existing requirement groups */}
      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold text-foreground">
            Configured requirement groups
          </h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Review the groups and credentials currently configured for this
            service.
          </p>
        </div>

        {groups.length === 0 && (
          <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <span className="text-xl">+</span>
            </div>

            <p className="mt-3 text-sm font-semibold text-foreground">
              No credential requirements yet
            </p>

            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
              {canManageRequirements
                ? "Start by creating a requirement group. You can then add the specific qualifications professionals need for this service."
                : "No professional credential requirements have been configured for this service."}
            </p>
          </div>
        )}

        {groups.map((group, index) => (
          <article
            key={group.id}
            className="overflow-hidden rounded-xl border border-border"
          >
            {/* Group heading */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  REQUIREMENT GROUP {index + 1}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {group.name}
                </p>
              </div>

              <span className="rounded-full bg-background px-3 py-1 text-xs text-muted-foreground">
                {group.requirements.length}{" "}
                {group.requirements.length === 1 ? "credential" : "credentials"}
              </span>
            </div>

            <div className="space-y-5 p-4">
              {/* Group configuration */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor={`group-name-${group.id}`}
                    className={labelClassName}
                  >
                    Requirement group name
                  </label>

                  <input
                    id={`group-name-${group.id}`}
                    value={group.name}
                    onChange={(event) =>
                      updateGroupField(group.id, "name", event.target.value)
                    }
                    className={inputClassName}
                    maxLength={120}
                    disabled={!canManageRequirements || isPending}
                    placeholder="e.g. Core Professional Qualification"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`group-description-${group.id}`}
                    className={labelClassName}
                  >
                    What does this group represent?
                  </label>

                  <textarea
                    id={`group-description-${group.id}`}
                    value={group.description ?? ""}
                    onChange={(event) =>
                      updateGroupField(
                        group.id,
                        "description",
                        event.target.value,
                      )
                    }
                    className={inputClassName}
                    rows={2}
                    maxLength={1000}
                    disabled={!canManageRequirements || isPending}
                    placeholder="Explain why these qualifications are required."
                  />
                </div>

                <div>
                  <label
                    htmlFor={`group-match-${group.id}`}
                    className={labelClassName}
                  >
                    How should these credentials be matched?
                  </label>

                  <select
                    id={`group-match-${group.id}`}
                    value={group.matchMode}
                    onChange={(event) =>
                      updateGroupField(
                        group.id,
                        "matchMode",
                        event.target.value,
                      )
                    }
                    className={inputClassName}
                    disabled={!canManageRequirements || isPending}
                  >
                    <option value="ALL_OF">All credentials are required</option>
                    <option value="ANY_OF">
                      Any one credential is sufficient
                    </option>
                  </select>

                  <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 text-xs leading-5 text-muted-foreground">
                    {getMatchModeDescription(group.matchMode)}
                  </p>
                </div>

                {canManageRequirements && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateGroup(group)}
                      disabled={isPending || !group.name.trim()}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save group changes
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(group)}
                      disabled={isPending}
                      className="rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Delete group
                    </button>
                  </div>
                )}
              </div>

              {/* Individual credentials */}
              <div className="space-y-3 border-t border-border pt-5">
                <div>
                  <h5 className="text-sm font-semibold text-foreground">
                    Required credentials
                  </h5>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Add the specific qualifications that belong to this group.
                    Each credential should describe one qualification.
                  </p>
                </div>

                {group.requirements.length === 0 && (
                  <div className="rounded-lg border border-dashed border-border p-4">
                    <p className="text-sm font-medium text-foreground">
                      No credentials added to this group
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {canManageRequirements
                        ? "Use the form below to add the first credential."
                        : "There are currently no credentials in this group."}
                    </p>
                  </div>
                )}

                {group.requirements.map((requirement, requirementIndex) => (
                  <div
                    key={requirement.id}
                    className="space-y-4 rounded-lg border border-border bg-muted/20 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        CREDENTIAL {requirementIndex + 1}
                      </p>

                      <span className="rounded-full bg-background px-2.5 py-1 text-xs text-muted-foreground">
                        {getCredentialTypeLabel(requirement.credentialType)}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`credential-type-${requirement.id}`}
                          className={labelClassName}
                        >
                          Type of qualification
                        </label>

                        <select
                          id={`credential-type-${requirement.id}`}
                          value={requirement.credentialType}
                          onChange={(event) =>
                            updateRequirementField(
                              group.id,
                              requirement.id,
                              "credentialType",
                              event.target.value,
                            )
                          }
                          className={inputClassName}
                          disabled={!canManageRequirements || isPending}
                        >
                          {credentialTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`credential-name-${requirement.id}`}
                          className={labelClassName}
                        >
                          Exact qualification name
                        </label>

                        <input
                          id={`credential-name-${requirement.id}`}
                          value={requirement.credentialName ?? ""}
                          onChange={(event) =>
                            updateRequirementField(
                              group.id,
                              requirement.id,
                              "credentialName",
                              event.target.value,
                            )
                          }
                          className={inputClassName}
                          maxLength={200}
                          placeholder="e.g. Bachelor of Physiotherapy"
                          disabled={!canManageRequirements || isPending}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`credential-issuer-${requirement.id}`}
                        className={labelClassName}
                      >
                        Issuing institution or regulatory body
                      </label>

                      <input
                        id={`credential-issuer-${requirement.id}`}
                        value={requirement.issuingBody ?? ""}
                        onChange={(event) =>
                          updateRequirementField(
                            group.id,
                            requirement.id,
                            "issuingBody",
                            event.target.value,
                          )
                        }
                        className={inputClassName}
                        maxLength={200}
                        placeholder="e.g. Name of university or professional regulatory body"
                        disabled={!canManageRequirements || isPending}
                      />

                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Enter the organisation that awards, issues or regulates
                        this qualification. Leave blank if it does not apply.
                      </p>
                    </div>

                    {canManageRequirements && (
                      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateRequirement(group.id, requirement)
                          }
                          disabled={
                            isPending || !requirement.credentialName?.trim()
                          }
                          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Save credential
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteRequirement(group.id, requirement)
                          }
                          disabled={isPending}
                          className="rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Delete credential
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Add a credential */}
              {canManageRequirements && (
                <form
                  onSubmit={(event) => handleCreateRequirement(event, group.id)}
                  className="space-y-4 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4"
                >
                  <div>
                    <h5 className="text-sm font-semibold text-foreground">
                      Add a credential to this group
                    </h5>

                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Enter one qualification at a time. You can add more
                      credentials to this group after saving.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`new-type-${group.id}`}
                      className={labelClassName}
                    >
                      Type of qualification
                    </label>

                    <select
                      id={`new-type-${group.id}`}
                      value={
                        newRequirements[group.id]?.credentialType ??
                        emptyRequirement.credentialType
                      }
                      onChange={(event) =>
                        updateNewRequirement(
                          group.id,
                          "credentialType",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                      disabled={isPending}
                    >
                      {credentialTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {
                        credentialTypeOptions.find(
                          (option) =>
                            option.value ===
                            (newRequirements[group.id]?.credentialType ??
                              emptyRequirement.credentialType),
                        )?.description
                      }
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`new-name-${group.id}`}
                      className={labelClassName}
                    >
                      Exact qualification name
                      <span className="ml-1 text-destructive">*</span>
                    </label>

                    <input
                      id={`new-name-${group.id}`}
                      value={newRequirements[group.id]?.credentialName ?? ""}
                      onChange={(event) =>
                        updateNewRequirement(
                          group.id,
                          "credentialName",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                      maxLength={200}
                      placeholder="e.g. Bachelor of Physiotherapy"
                      required
                      disabled={isPending}
                    />

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Use the official or commonly recognised name of the
                      qualification.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`new-issuer-${group.id}`}
                      className={labelClassName}
                    >
                      Issuing institution or regulatory body
                    </label>

                    <input
                      id={`new-issuer-${group.id}`}
                      value={newRequirements[group.id]?.issuingBody ?? ""}
                      onChange={(event) =>
                        updateNewRequirement(
                          group.id,
                          "issuingBody",
                          event.target.value,
                        )
                      }
                      className={inputClassName}
                      maxLength={200}
                      placeholder="e.g. University or professional regulatory body"
                      disabled={isPending}
                    />

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Optional. Enter the organisation responsible for issuing
                      or regulating the qualification.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isPending ||
                      !newRequirements[group.id]?.credentialName?.trim()
                    }
                    className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending ? "Adding credential..." : "Add credential"}
                  </button>
                </form>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Create a new requirement group */}
      {canManageRequirements && (
        <form
          onSubmit={handleCreateGroup}
          className="space-y-5 rounded-xl border border-border p-4 sm:p-5"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                +
              </span>

              <h4 className="text-sm font-semibold text-foreground">
                Create a requirement group
              </h4>
            </div>

            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Group related qualifications together. For example, you could
              create a core professional qualification group and a separate
              specialist qualification group.
            </p>
          </div>

          <div>
            <label htmlFor="new-group-name" className={labelClassName}>
              Group name
              <span className="ml-1 text-destructive">*</span>
            </label>

            <input
              id="new-group-name"
              value={newGroupName}
              onChange={(event) => setNewGroupName(event.target.value)}
              className={inputClassName}
              maxLength={120}
              placeholder="e.g. Core Professional Qualification"
              required
              disabled={isPending}
            />

            <p className="mt-1.5 text-xs text-muted-foreground">
              Choose a short name that describes the purpose of this group.
            </p>
          </div>

          <div>
            <label htmlFor="new-group-description" className={labelClassName}>
              Group description
            </label>

            <textarea
              id="new-group-description"
              value={newGroupDescription}
              onChange={(event) => setNewGroupDescription(event.target.value)}
              className={inputClassName}
              rows={3}
              maxLength={1000}
              placeholder="Explain which qualifications belong in this group and why they are needed."
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="new-group-match" className={labelClassName}>
              Matching rule
            </label>

            <select
              id="new-group-match"
              value={newGroupMatchMode}
              onChange={(event) =>
                setNewGroupMatchMode(event.target.value as MatchMode)
              }
              className={inputClassName}
              disabled={isPending}
            >
              <option value="ALL_OF">
                All credentials in this group are required
              </option>
              <option value="ANY_OF">
                Any one credential in this group is sufficient
              </option>
            </select>

            <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
              {getMatchModeDescription(newGroupMatchMode)}
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted-foreground">
              After creating the group, you can add its individual credentials.
            </p>

            <button
              type="submit"
              disabled={isPending || !newGroupName.trim()}
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Creating group..." : "Create requirement group"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
