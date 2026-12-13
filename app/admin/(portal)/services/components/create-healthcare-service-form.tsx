"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";

import { createHealthcareService } from "../actions/create-healthcare-service";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type PricingType =
  | "FIXED_PRICE"
  | "STARTING_PRICE"
  | "PRICE_ON_REQUEST"
  | "NO_PRICE_DISPLAY";

type ServiceCategoryOption = {
  id: string;
  name: string;
  isActive: boolean;
};

type CredentialType =
  | "DEGREE"
  | "PROFESSIONAL_LICENSE"
  | "SPECIALIST_CERTIFICATION"
  | "TRAINING_CERTIFICATE"
  | "OTHER";

type CredentialMatchMode = "ALL_OF" | "ANY_OF";

type CredentialRequirementFormItem = {
  id: string;
  credentialType: CredentialType;
  credentialName: string;
  issuingBody: string;
};

type CredentialRequirementGroupFormItem = {
  id: string;
  name: string;
  description: string;
  matchMode: CredentialMatchMode;
  requirements: CredentialRequirementFormItem[];
};

type CreateHealthcareServiceFormProps = {
  categories: ServiceCategoryOption[];
  canManageRequirements: boolean;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const appointmentModeOptions: {
  value: AppointmentMode;
  label: string;
  description: string;
}[] = [
  {
    value: "IN_PERSON",
    label: "In-person",
    description: "Appointments at a healthcare facility",
  },
  {
    value: "HOME_VISIT",
    label: "Home visit",
    description: "Healthcare services delivered at home",
  },
  {
    value: "VIRTUAL",
    label: "Virtual",
    description: "Remote consultations",
  },
];

const pricingOptions: {
  value: PricingType;
  label: string;
}[] = [
  { value: "NO_PRICE_DISPLAY", label: "Do not display pricing" },
  { value: "PRICE_ON_REQUEST", label: "Price on request" },
  { value: "FIXED_PRICE", label: "Fixed price" },
  { value: "STARTING_PRICE", label: "Starting from" },
];

export default function CreateHealthcareServiceForm({
  categories,
  canManageRequirements,
}: CreateHealthcareServiceFormProps) {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [credentialRequirementGroups, setCredentialRequirementGroups] =
    useState<CredentialRequirementGroupFormItem[]>([]);

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");

  const [defaultDurationMinutes, setDefaultDurationMinutes] = useState("");
  const [bufferMinutes, setBufferMinutes] = useState("0");
  const [appointmentModes, setAppointmentModes] = useState<AppointmentMode[]>(
    [],
  );

  const [pricingType, setPricingType] =
    useState<PricingType>("NO_PRICE_DISPLAY");
  const [priceAmount, setPriceAmount] = useState("");

  const [preAppointmentInstructions, setPreAppointmentInstructions] =
    useState("");
  const [sortOrder, setSortOrder] = useState("0");

  // Image management state.
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Only active categories can be assigned to new healthcare services.
  const activeCategories = categories.filter((category) => category.isActive);

  const requiresPrice =
    pricingType === "FIXED_PRICE" || pricingType === "STARTING_PRICE";

  // Clean up temporary image preview URLs.
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  function toggleAppointmentMode(mode: AppointmentMode) {
    setAppointmentModes((current) =>
      current.includes(mode)
        ? current.filter((item) => item !== mode)
        : [...current, mode],
    );
  }

  function handlePricingTypeChange(value: PricingType) {
    setPricingType(value);

    if (value !== "FIXED_PRICE" && value !== "STARTING_PRICE") {
      setPriceAmount("");
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    setImageError("");

    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError("Only JPEG, PNG and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
      setImageError(
        "Image must be greater than 0 bytes and no larger than 5 MB.",
      );
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleRemoveImage() {
    setSelectedImage(null);
    setImagePreview(null);
    setImageError("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }

  async function uploadServiceImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/healthcare-services/image", {
      method: "POST",
      body: formData,
    });

    const result = (await response.json()) as {
      key?: string;
      error?: string;
    };

    if (!response.ok || !result.key) {
      throw new Error(result.error || "Unable to upload the service image.");
    }

    return result.key;
  }

  function handleAddRequirementGroup() {
    setCredentialRequirementGroups((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name: "",
        description: "",
        matchMode: "ALL_OF",
        requirements: [],
      },
    ]);
  }

  function handleRemoveRequirementGroup(groupId: string) {
    setCredentialRequirementGroups((current) =>
      current.filter((group) => group.id !== groupId),
    );
  }

  function handleRequirementGroupChange(
    groupId: string,
    field: "name" | "description" | "matchMode",
    value: string,
  ) {
    setCredentialRequirementGroups((current) =>
      current.map((group) => {
        if (group.id !== groupId) {
          return group;
        }

        if (field === "matchMode") {
          return {
            ...group,
            matchMode: value as CredentialMatchMode,
          };
        }

        return {
          ...group,
          [field]: value,
        };
      }),
    );
  }

  function handleAddCredential(groupId: string) {
    setCredentialRequirementGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              requirements: [
                ...group.requirements,
                {
                  id: crypto.randomUUID(),
                  credentialType: "DEGREE",
                  credentialName: "",
                  issuingBody: "",
                },
              ],
            }
          : group,
      ),
    );
  }

  function handleRemoveCredential(groupId: string, credentialId: string) {
    setCredentialRequirementGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              requirements: group.requirements.filter(
                (requirement) => requirement.id !== credentialId,
              ),
            }
          : group,
      ),
    );
  }

  function handleCredentialChange(
    groupId: string,
    credentialId: string,
    field: "credentialType" | "credentialName" | "issuingBody",
    value: string,
  ) {
    setCredentialRequirementGroups((current) =>
      current.map((group) => {
        if (group.id !== groupId) {
          return group;
        }

        return {
          ...group,
          requirements: group.requirements.map((requirement) => {
            if (requirement.id !== credentialId) {
              return requirement;
            }

            if (field === "credentialType") {
              return {
                ...requirement,
                credentialType: value as CredentialType,
              };
            }

            return {
              ...requirement,
              [field]: value,
            };
          }),
        };
      }),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setImageError("");

    if (canManageRequirements) {
      for (const group of credentialRequirementGroups) {
        if (!group.name.trim()) {
          setError(
            "Please provide a name for every credential requirement group.",
          );
          return;
        }

        if (group.requirements.length === 0) {
          setError(
            `Please add at least one credential to the "${group.name}" group.`,
          );
          return;
        }

        if (group.requirements.some((item) => !item.credentialName.trim())) {
          setError(
            `Please provide a name for every credential in the "${group.name}" group.`,
          );
          return;
        }
      }
    }

    const payload = {
      name,
      categoryId,
      shortDescription,
      description,
      defaultDurationMinutes:
        defaultDurationMinutes.trim() === ""
          ? null
          : Number(defaultDurationMinutes),
      bufferMinutes: Number(bufferMinutes),
      appointmentModes,
      pricingType,
      priceAmount: requiresPrice ? priceAmount : null,
      preAppointmentInstructions,
      sortOrder: Number(sortOrder),
      credentialRequirementGroups: canManageRequirements
        ? credentialRequirementGroups.map((group) => ({
            name: group.name,
            description: group.description,
            matchMode: group.matchMode,
            requirements: group.requirements.map((requirement) => ({
              credentialType: requirement.credentialType,
              credentialName: requirement.credentialName,
              issuingBody: requirement.issuingBody,
            })),
          }))
        : [],
    };

    startTransition(async () => {
      try {
        // Upload the image first, if one was selected.
        let imageKey: string | undefined;

        if (selectedImage) {
          imageKey = await uploadServiceImage(selectedImage);
        }

        const result = await createHealthcareService({
          ...payload,
          ...(imageKey ? { imageKey } : {}),
        });

        // The server action returns success/message, not an error object.
        if (!result.success) {
          setError(result.message);
          return;
        }

        router.push("/admin/services");
        router.refresh();
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to create the service. Please try again.",
        );
      }
    });
  }

  const inputClassName =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  const labelClassName = "mb-1.5 block text-sm font-medium text-foreground";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {/* Basic information */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Basic Information
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Provide the service name and the information used to describe it.
          </p>
        </div>

        <div>
          <label htmlFor="service-name" className={labelClassName}>
            Service name <span className="text-destructive">*</span>
          </label>

          <input
            id="service-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClassName}
            placeholder="e.g. Physician Consultation"
            maxLength={150}
            required
            disabled={isPending}
          />
        </div>

        <div>
          <label htmlFor="service-category" className={labelClassName}>
            Category <span className="text-destructive">*</span>
          </label>

          <select
            id="service-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className={inputClassName}
            required
            disabled={isPending || activeCategories.length === 0}
          >
            <option value="">Select a category</option>

            {activeCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <p className="mt-1.5 text-xs text-muted-foreground">
            {activeCategories.length > 0
              ? "Select the category this healthcare service belongs to."
              : "No active categories are available. Activate a category before creating a healthcare service."}
          </p>
        </div>

        <div>
          <label htmlFor="short-description" className={labelClassName}>
            Short description
          </label>

          <textarea
            id="short-description"
            value={shortDescription}
            onChange={(event) => setShortDescription(event.target.value)}
            className={inputClassName}
            rows={2}
            maxLength={300}
            placeholder="A brief summary of this service"
            disabled={isPending}
          />
        </div>

        <div>
          <label htmlFor="description" className={labelClassName}>
            Full description
          </label>

          <textarea
            id="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={inputClassName}
            rows={5}
            maxLength={5000}
            placeholder="Describe what this service involves..."
            disabled={isPending}
          />
        </div>
      </section>

      {/* Service image */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Service Image
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Upload an image for this healthcare service. JPEG, PNG and WebP
            images are supported, up to 5 MB.
          </p>
        </div>

        {imagePreview ? (
          <div className="space-y-3">
            <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-lg border border-border bg-muted">
              <Image
                src={imagePreview}
                alt={`${name || "Healthcare service"} image preview`}
                fill
                unoptimized
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 448px"
              />
            </div>

            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={isPending}
              className="text-sm font-medium text-destructive transition hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Remove image
            </button>
          </div>
        ) : (
          <div className="flex aspect-video w-full max-w-md items-center justify-center rounded-lg border border-dashed border-border bg-muted/30">
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">
                No service image selected
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Choose an image to preview it here.
              </p>
            </div>
          </div>
        )}

        <div className="max-w-md">
          <label htmlFor="service-image" className={labelClassName}>
            Upload service image
          </label>

          <input
            ref={imageInputRef}
            id="service-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={isPending}
            className="block w-full text-sm text-foreground file:mr-4 file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/20 disabled:opacity-50"
          />

          {imageError && (
            <p className="mt-2 text-xs text-destructive" role="alert">
              {imageError}
            </p>
          )}

          {selectedImage && (
            <p className="mt-2 text-xs text-muted-foreground">
              Selected: {selectedImage.name}
            </p>
          )}
        </div>
      </section>

      {/* Appointment settings */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Appointment Settings
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Configure the basic appointment arrangements for this service.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="duration" className={labelClassName}>
              Default duration (minutes)
            </label>

            <input
              id="duration"
              type="number"
              min="1"
              step="1"
              value={defaultDurationMinutes}
              onChange={(event) =>
                setDefaultDurationMinutes(event.target.value)
              }
              className={inputClassName}
              placeholder="e.g. 30"
              disabled={isPending}
            />

            <p className="mt-1.5 text-xs text-muted-foreground">
              Can be configured later.
            </p>
          </div>

          <div>
            <label htmlFor="buffer" className={labelClassName}>
              Buffer time (minutes)
            </label>

            <input
              id="buffer"
              type="number"
              min="0"
              step="1"
              value={bufferMinutes}
              onChange={(event) => setBufferMinutes(event.target.value)}
              className={inputClassName}
              required
              disabled={isPending}
            />

            <p className="mt-1.5 text-xs text-muted-foreground">
              Time between appointments.
            </p>
          </div>
        </div>

        <div>
          <p className={labelClassName}>Supported appointment modes</p>

          <div className="space-y-3">
            {appointmentModeOptions.map((mode) => (
              <label
                key={mode.value}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3"
              >
                <input
                  type="checkbox"
                  checked={appointmentModes.includes(mode.value)}
                  onChange={() => toggleAppointmentMode(mode.value)}
                  className="mt-1 size-4 accent-primary"
                  disabled={isPending}
                />

                <span>
                  <span className="block text-sm font-medium text-foreground">
                    {mode.label}
                  </span>

                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {mode.description}
                  </span>
                </span>
              </label>
            ))}
          </div>

          <p className="mt-1.5 text-xs text-muted-foreground">
            You can configure supported modes now or later.
          </p>
        </div>
      </section>

      {/* Pricing */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">Pricing</h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Choose how pricing should be presented to visitors. No payment is
            collected through this setting.
          </p>
        </div>

        <div>
          <label htmlFor="pricing-type" className={labelClassName}>
            Pricing type
          </label>

          <select
            id="pricing-type"
            value={pricingType}
            onChange={(event) =>
              handlePricingTypeChange(event.target.value as PricingType)
            }
            className={inputClassName}
            disabled={isPending}
          >
            {pricingOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {requiresPrice && (
          <div>
            <label htmlFor="price-amount" className={labelClassName}>
              Amount (NGN) <span className="text-destructive">*</span>
            </label>

            <input
              id="price-amount"
              type="number"
              min="0"
              step="0.01"
              value={priceAmount}
              onChange={(event) => setPriceAmount(event.target.value)}
              className={inputClassName}
              placeholder="e.g. 15000"
              required
              disabled={isPending}
            />
          </div>
        )}
      </section>

      {/* Professional credential requirements */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Professional Credential Requirements
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Specify the professional qualifications required to provide this
            healthcare service. This section is optional.
          </p>
        </div>

        {!canManageRequirements ? (
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              You do not have permission to configure professional credential
              requirements. An authorised administrator can add them after the
              service has been created.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-lg bg-muted/40 p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">ALL_OF:</strong> A
                professional must hold every credential in the group.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                <strong className="text-foreground">ANY_OF:</strong> A
                professional must hold at least one credential in the group.
              </p>
            </div>

            {credentialRequirementGroups.map((group, groupIndex) => (
              <div
                key={group.id}
                className="space-y-4 rounded-lg border border-border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    Requirement Group {groupIndex + 1}
                  </h4>

                  <button
                    type="button"
                    onClick={() => handleRemoveRequirementGroup(group.id)}
                    disabled={isPending}
                    className="text-sm font-medium text-destructive transition hover:underline disabled:opacity-50"
                  >
                    Remove group
                  </button>
                </div>

                <div>
                  <label
                    htmlFor={`credential-group-name-${group.id}`}
                    className={labelClassName}
                  >
                    Group name <span className="text-destructive">*</span>
                  </label>

                  <input
                    id={`credential-group-name-${group.id}`}
                    value={group.name}
                    onChange={(event) =>
                      handleRequirementGroupChange(
                        group.id,
                        "name",
                        event.target.value,
                      )
                    }
                    className={inputClassName}
                    placeholder="e.g. Professional Qualifications"
                    maxLength={120}
                    disabled={isPending}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`credential-group-description-${group.id}`}
                    className={labelClassName}
                  >
                    Description
                  </label>

                  <textarea
                    id={`credential-group-description-${group.id}`}
                    value={group.description}
                    onChange={(event) =>
                      handleRequirementGroupChange(
                        group.id,
                        "description",
                        event.target.value,
                      )
                    }
                    className={inputClassName}
                    rows={2}
                    maxLength={1000}
                    placeholder="Explain the qualifications required, if necessary."
                    disabled={isPending}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`credential-group-match-${group.id}`}
                    className={labelClassName}
                  >
                    Credential matching rule
                  </label>

                  <select
                    id={`credential-group-match-${group.id}`}
                    value={group.matchMode}
                    onChange={(event) =>
                      handleRequirementGroupChange(
                        group.id,
                        "matchMode",
                        event.target.value,
                      )
                    }
                    className={inputClassName}
                    disabled={isPending}
                  >
                    <option value="ALL_OF">
                      ALL_OF — All credentials required
                    </option>
                    <option value="ANY_OF">
                      ANY_OF — Any one credential required
                    </option>
                  </select>
                </div>

                <div className="space-y-4 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="text-sm font-medium text-foreground">
                      Required credentials
                    </h5>

                    <button
                      type="button"
                      onClick={() => handleAddCredential(group.id)}
                      disabled={isPending}
                      className="text-sm font-medium text-primary transition hover:text-secondary disabled:opacity-50"
                    >
                      + Add credential
                    </button>
                  </div>

                  {group.requirements.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No credentials added to this group yet.
                    </p>
                  )}

                  {group.requirements.map((requirement, requirementIndex) => (
                    <div
                      key={requirement.id}
                      className="space-y-3 rounded-lg bg-muted/30 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">
                          Credential {requirementIndex + 1}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveCredential(group.id, requirement.id)
                          }
                          disabled={isPending}
                          className="text-xs font-medium text-destructive transition hover:underline disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>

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
                            handleCredentialChange(
                              group.id,
                              requirement.id,
                              "credentialType",
                              event.target.value,
                            )
                          }
                          className={inputClassName}
                          disabled={isPending}
                        >
                          <option value="DEGREE">Degree</option>
                          <option value="PROFESSIONAL_LICENSE">
                            Professional licence
                          </option>
                          <option value="SPECIALIST_CERTIFICATION">
                            Specialist certification
                          </option>
                          <option value="TRAINING_CERTIFICATE">
                            Training certificate
                          </option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`credential-name-${requirement.id}`}
                          className={labelClassName}
                        >
                          Credential name{" "}
                          <span className="text-destructive">*</span>
                        </label>

                        <input
                          id={`credential-name-${requirement.id}`}
                          value={requirement.credentialName}
                          onChange={(event) =>
                            handleCredentialChange(
                              group.id,
                              requirement.id,
                              "credentialName",
                              event.target.value,
                            )
                          }
                          className={inputClassName}
                          placeholder="e.g. Bachelor of Nursing"
                          maxLength={200}
                          disabled={isPending}
                        />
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
                          value={requirement.issuingBody}
                          onChange={(event) =>
                            handleCredentialChange(
                              group.id,
                              requirement.id,
                              "issuingBody",
                              event.target.value,
                            )
                          }
                          className={inputClassName}
                          placeholder="e.g. Nursing and Midwifery Council of Nigeria"
                          maxLength={200}
                          disabled={isPending}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleAddRequirementGroup}
              disabled={isPending}
              className="rounded-lg border border-primary px-4 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Add requirement group
            </button>
          </>
        )}
      </section>

      {/* Additional information */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Additional Information
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Optional instructions and listing arrangement.
          </p>
        </div>

        <div>
          <label
            htmlFor="pre-appointment-instructions"
            className={labelClassName}
          >
            Pre-appointment instructions
          </label>

          <textarea
            id="pre-appointment-instructions"
            value={preAppointmentInstructions}
            onChange={(event) =>
              setPreAppointmentInstructions(event.target.value)
            }
            className={inputClassName}
            rows={3}
            maxLength={2000}
            placeholder="Instructions patients should know before requesting this service"
            disabled={isPending}
          />
        </div>

        <div className="max-w-xs">
          <label htmlFor="sort-order" className={labelClassName}>
            Display order
          </label>

          <input
            id="sort-order"
            type="number"
            min="0"
            step="1"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className={inputClassName}
            required
            disabled={isPending}
          />

          <p className="mt-1.5 text-xs text-muted-foreground">
            Lower numbers appear first.
          </p>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.push("/admin/services")}
          disabled={isPending}
          className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isPending || activeCategories.length === 0}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Creating service..." : "Create service"}
        </button>
      </div>
    </form>
  );
}
