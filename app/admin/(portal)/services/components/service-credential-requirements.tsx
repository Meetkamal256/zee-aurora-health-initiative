"use client";

import { useState, useTransition } from "react";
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
    ? "Every credential listed in this group is required for the service."
    : "At least one of the credentials listed in this group is required.";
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
    <section className="space-y-5 rounded-xl border border-border bg-background p-5">
      {/* Section introduction */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Professional Credential Requirements
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Specify the professional qualifications required to provide this
              healthcare service.
            </p>
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {groups.length} {groups.length === 1 ? "group" : "groups"}
          </span>
        </div>
      </div>

      {/* Feedback messages */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground"
        >
          {success}
        </div>
      )}

      {/* Permission message and matching rule explanation */}
      {!canManageRequirements ? (
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">
            You do not have permission to configure professional credential
            requirements. An authorised administrator can manage them.
          </p>
        </div>
      ) : (
        <div className="rounded-lg bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">ALL_OF:</strong> A professional
            must hold every credential in the group.
          </p>

          <p className="mt-2 text-sm text-muted-foreground">
            <strong className="text-foreground">ANY_OF:</strong> A professional
            must hold at least one credential in the group.
          </p>
        </div>
      )}

      {/* Existing requirement groups */}
      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold text-foreground">
            Requirement groups
          </h4>

          <p className="mt-1 text-xs text-muted-foreground">
            Review and manage the credentials currently required for this
            service.
          </p>
        </div>

        {groups.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-5 text-center">
            <p className="text-sm font-medium text-foreground">
              No requirements added yet
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {canManageRequirements
                ? "Add a requirement group to define the credentials needed for this service."
                : "No credential requirements have been configured for this service yet."}
            </p>
          </div>
        )}

        {groups.map((group, index) => (
          <article
            key={group.id}
            className="space-y-4 rounded-lg border border-border p-4"
          >
            {/* Group heading */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  REQUIREMENT GROUP {index + 1}
                </p>

                <h5 className="mt-1 text-sm font-semibold text-foreground">
                  {group.name}
                </h5>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  {group.requirements.length}{" "}
                  {group.requirements.length === 1
                    ? "credential"
                    : "credentials"}
                </span>
              </div>
            </div>

            {/* Group configuration */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor={`group-name-${group.id}`}
                  className={labelClassName}
                >
                  Group name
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
                  placeholder="e.g. Professional Qualifications"
                />
              </div>

              <div>
                <label
                  htmlFor={`group-description-${group.id}`}
                  className={labelClassName}
                >
                  Description (optional)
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
                  placeholder="Explain the qualifications required, if necessary."
                />
              </div>

              <div>
                <label
                  htmlFor={`group-match-${group.id}`}
                  className={labelClassName}
                >
                  Credential matching rule
                </label>

                <select
                  id={`group-match-${group.id}`}
                  value={group.matchMode}
                  onChange={(event) =>
                    updateGroupField(group.id, "matchMode", event.target.value)
                  }
                  className={inputClassName}
                  disabled={!canManageRequirements || isPending}
                >
                  <option value="ALL_OF">
                    ALL_OF — All credentials required
                  </option>

                  <option value="ANY_OF">
                    ANY_OF — Any one credential required
                  </option>
                </select>

                <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
                  {getMatchModeDescription(group.matchMode)}
                </p>
              </div>

              {canManageRequirements && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateGroup(group)}
                    disabled={isPending || !group.name.trim()}
                    className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending ? "Saving..." : "Save group changes"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteGroup(group)}
                    disabled={isPending}
                    className="rounded-lg border border-destructive/30 px-4 py-2.5 text-sm font-medium text-destructive transition hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Remove group
                  </button>
                </div>
              )}
            </div>

            {/* Individual credentials */}
            <div className="space-y-4 border-t border-border pt-4">
              <div>
                <h5 className="text-sm font-medium text-foreground">
                  Required credentials
                </h5>

                <p className="mt-1 text-xs text-muted-foreground">
                  Each entry should describe one credential required for this
                  service.
                </p>
              </div>

              {group.requirements.length === 0 && (
                <div className="rounded-lg border border-dashed border-border p-4">
                  <p className="text-sm text-muted-foreground">
                    No credentials added to this group yet.
                  </p>
                </div>
              )}

              {group.requirements.map((requirement, requirementIndex) => (
                <div
                  key={requirement.id}
                  className="space-y-3 rounded-lg bg-muted/30 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      Credential {requirementIndex + 1}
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
                        Credential type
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
                        Credential name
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
                        placeholder="e.g. Bachelor of Nursing"
                        disabled={!canManageRequirements || isPending}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`credential-issuer-${requirement.id}`}
                      className={labelClassName}
                    >
                      Issuing body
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
                      placeholder="e.g. Nursing and Midwifery Council of Nigeria"
                      disabled={!canManageRequirements || isPending}
                    />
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
                        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Save credential
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteRequirement(group.id, requirement)
                        }
                        disabled={isPending}
                        className="rounded-lg border border-destructive/30 px-4 py-2.5 text-sm font-medium text-destructive transition hover:bg-destructive/5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Remove credential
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
                    Add a required credential
                  </h5>

                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Enter one credential at a time. You can add more to this
                    group after saving.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor={`new-type-${group.id}`}
                    className={labelClassName}
                  >
                    Credential type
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
                </div>

                <div>
                  <label
                    htmlFor={`new-name-${group.id}`}
                    className={labelClassName}
                  >
                    Credential name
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
                    placeholder="e.g. Bachelor of Nursing"
                    required
                    disabled={isPending}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`new-issuer-${group.id}`}
                    className={labelClassName}
                  >
                    Issuing body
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
                    placeholder="e.g. Nursing and Midwifery Council of Nigeria"
                    disabled={isPending}
                  />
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
            <h4 className="text-sm font-semibold text-foreground">
              Add a requirement group
            </h4>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Group related credentials together. For example, you could create
              one group for basic requirements and another for specialist
              requirements.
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
              placeholder="e.g. Professional Qualifications"
              required
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="new-group-description" className={labelClassName}>
              Description (optional)
            </label>

            <textarea
              id="new-group-description"
              value={newGroupDescription}
              onChange={(event) => setNewGroupDescription(event.target.value)}
              className={inputClassName}
              rows={3}
              maxLength={1000}
              placeholder="Explain the qualifications required, if necessary."
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="new-group-match" className={labelClassName}>
              Credential matching rule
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
              <option value="ALL_OF">ALL_OF — All credentials required</option>

              <option value="ANY_OF">
                ANY_OF — Any one credential required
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
              {isPending ? "Creating group..." : "Add requirement group"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
