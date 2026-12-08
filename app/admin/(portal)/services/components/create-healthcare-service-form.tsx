"use client";

import { useState, useTransition, type FormEvent } from "react";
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

type CreateHealthcareServiceFormProps = {
  categories: ServiceCategoryOption[];
};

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
}: CreateHealthcareServiceFormProps) {
  const router = useRouter();
  
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  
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
  
  // Only active categories can be assigned to new healthcare services.
  const activeCategories = categories.filter((category) => category.isActive);
  
  const requiresPrice =
    pricingType === "FIXED_PRICE" || pricingType === "STARTING_PRICE";
  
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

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
    };

    startTransition(async () => {
      try {
        const result = await createHealthcareService(payload);

        if ("error" in result) {
          const messages: Record<string, string> = {
            CATEGORY_NOT_FOUND: "The selected category could not be found.",
            DUPLICATE_SLUG:
              "A service with a similar name already exists. Try a different name.",
            UNAUTHORIZED: "You are not authorised to create services.",
            VALIDATION_ERROR: "Please check the information you entered.",
          };

          const errorCode =
            typeof result.error === "string" ? result.error : "";

          setError(
            messages[errorCode] ?? "Something went wrong. Please try again.",
          );
          return;
        }

        router.push("/admin/services");
        router.refresh();
      } catch {
        setError("Unable to create the service. Please try again.");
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
