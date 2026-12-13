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

import { updateHealthcareService } from "../actions/update-healthcare-service";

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

type HealthcareServiceForEdit = {
  id: string;
  name: string;
  categoryId: string;
  image: string | null;
  imageUrl: string | null;
  shortDescription: string | null;
  description: string | null;
  defaultDurationMinutes: number | null;
  bufferMinutes: number;
  appointmentModes: AppointmentMode[];
  pricingType: PricingType;
  priceAmount: string | null;
  preAppointmentInstructions: string | null;
  sortOrder: number;
  category: {
    id: string;
    name: string;
    isActive: boolean;
  };
};

type EditHealthcareServiceFormProps = {
  service: HealthcareServiceForEdit;
  categories: ServiceCategoryOption[];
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

export default function EditHealthcareServiceForm({
  service,
  categories,
}: EditHealthcareServiceFormProps) {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [priceError, setPriceError] = useState("");
  const [imageError, setImageError] = useState("");

  const [name, setName] = useState(service.name);
  const [categoryId, setCategoryId] = useState(service.categoryId);
  const [shortDescription, setShortDescription] = useState(
    service.shortDescription ?? "",
  );
  const [description, setDescription] = useState(service.description ?? "");

  const [defaultDurationMinutes, setDefaultDurationMinutes] = useState(
    service.defaultDurationMinutes?.toString() ?? "",
  );
  const [bufferMinutes, setBufferMinutes] = useState(
    service.bufferMinutes.toString(),
  );
  const [appointmentModes, setAppointmentModes] = useState<AppointmentMode[]>(
    service.appointmentModes,
  );

  const [pricingType, setPricingType] = useState<PricingType>(
    service.pricingType,
  );
  const [priceAmount, setPriceAmount] = useState(service.priceAmount ?? "");

  const [preAppointmentInstructions, setPreAppointmentInstructions] = useState(
    service.preAppointmentInstructions ?? "",
  );
  const [sortOrder, setSortOrder] = useState(service.sortOrder.toString());

  // Image management state.
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(
    service.imageUrl,
  );
  const [removeImage, setRemoveImage] = useState(false);

  // Clean up temporary preview URLs.
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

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
    setError("");
    setPriceError("");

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
    setRemoveImage(false);
  }

  function handleRemoveImage() {
    setSelectedImage(null);
    setImagePreview(null);
    setRemoveImage(Boolean(service.image));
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setImageError("");

    if (requiresPrice) {
      const parsedPrice = Number(priceAmount);

      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setPriceError("Enter a price greater than zero.");
        return;
      }
    }

    setPriceError("");

    startTransition(async () => {
      try {
        // Upload a replacement image before updating the database.
        let imageKey: string | undefined;

        if (selectedImage) {
          imageKey = await uploadServiceImage(selectedImage);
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
          ...(imageKey ? { imageKey } : {}),
          ...(removeImage ? { removeImage: true } : {}),
        };

        const result = await updateHealthcareService(service.id, payload);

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
            : "Unable to update the service. Please try again.",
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
            Update the service name and the information used to describe it.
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
            disabled={isPending}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {!category.isActive ? " (Inactive — current category)" : ""}
              </option>
            ))}
          </select>
          
          <p className="mt-1.5 text-xs text-muted-foreground">
            {service.category.isActive
              ? "Select the category this healthcare service belongs to."
              : "This service currently belongs to an inactive category. You can keep it assigned or select an active category."}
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
            Manage the image displayed for this healthcare service. JPEG, PNG
            and WebP images are supported, up to 5 MB.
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
                Choose an image to add to this service.
              </p>
            </div>
          </div>
        )}
        
        <div className="max-w-md">
          <label htmlFor="service-image" className={labelClassName}>
            {service.image ? "Replace service image" : "Upload service image"}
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
              onChange={(event) => {
                const value = event.target.value;
                
                setPriceAmount(value);
                
                if (value.trim() === "") {
                  setPriceError("");
                } else if (
                  !Number.isFinite(Number(value)) ||
                  Number(value) <= 0
                ) {
                  setPriceError("Enter a price greater than zero.");
                } else {
                  setPriceError("");
                }
              }}
              className={`${inputClassName} ${
                priceError ? "border-destructive focus:border-destructive" : ""
              }`}
              placeholder="e.g. 15000"
              required
              disabled={isPending}
              aria-invalid={Boolean(priceError)}
              aria-describedby="price-amount-help"
            />
            
            {priceError && (
              <p className="mt-1.5 text-xs text-destructive" role="alert">
                {priceError}
              </p>
            )}
            
            <p
              id="price-amount-help"
              className="mt-1.5 text-xs text-muted-foreground"
            >
              Enter an amount greater than zero. Up to two decimal places are
              allowed.
            </p>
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
          disabled={isPending}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving changes..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
