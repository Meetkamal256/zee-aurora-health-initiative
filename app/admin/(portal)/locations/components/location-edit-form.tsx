"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { updateLocation } from "../actions/update-location";

type LocationType = "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";

type LocationEditData = {
  id: string;
  name: string;
  type: LocationType;
  description: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
};

type LocationEditFormProps = {
  location: LocationEditData;
};

const locationTypeOptions: {
  value: LocationType;
  label: string;
  description: string;
}[] = [
  {
    value: "CLINIC",
    label: "Clinic",
    description: "A clinic providing outpatient healthcare services.",
  },
  {
    value: "HOSPITAL",
    label: "Hospital",
    description: "A hospital providing general or specialist healthcare.",
  },
  {
    value: "HEALTHCARE_CENTRE",
    label: "Healthcare centre",
    description: "A healthcare centre providing community-based services.",
  },
  {
    value: "OTHER",
    label: "Other",
    description: "Another type of healthcare facility.",
  },
];

export default function LocationEditForm({ location }: LocationEditFormProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const [name, setName] = useState(location.name);
  const [type, setType] = useState<LocationType>(location.type);
  const [description, setDescription] = useState(location.description ?? "");

  const [addressLine1, setAddressLine1] = useState(location.addressLine1);
  const [addressLine2, setAddressLine2] = useState(location.addressLine2 ?? "");
  const [city, setCity] = useState(location.city);
  const [state, setState] = useState(location.state);
  const [country, setCountry] = useState(location.country);
  const [postalCode, setPostalCode] = useState(location.postalCode ?? "");

  const [phone, setPhone] = useState(location.phone ?? "");
  const [email, setEmail] = useState(location.email ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      try {
        const result = await updateLocation({
          id: location.id,
          name,
          type,
          description,
          addressLine1,
          addressLine2,
          city,
          state,
          country,
          postalCode,
          phone,
          email,
        });

        if (!result.success) {
          setError(result.message);
          return;
        }

        router.push(`/admin/locations/${location.id}`);
        router.refresh();
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to update the healthcare location. Please try again.",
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
          className="rounded-lg border border-danger/30 bg-danger-muted px-4 py-3 text-sm font-medium text-danger"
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
            Update the name, type and description of this healthcare facility.
          </p>
        </div>

        <div>
          <label htmlFor="location-name" className={labelClassName}>
            Location name <span className="text-destructive">*</span>
          </label>

          <input
            id="location-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClassName}
            placeholder="e.g. ZAHI Medical Centre"
            maxLength={150}
            required
            disabled={isPending}
          />
        </div>

        <div>
          <label htmlFor="location-type" className={labelClassName}>
            Location type <span className="text-destructive">*</span>
          </label>

          <select
            id="location-type"
            value={type}
            onChange={(event) => setType(event.target.value as LocationType)}
            className={inputClassName}
            required
            disabled={isPending}
          >
            {locationTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <p className="mt-1.5 text-xs text-muted-foreground">
            {
              locationTypeOptions.find((option) => option.value === type)
                ?.description
            }
          </p>
        </div>

        <div>
          <label htmlFor="location-description" className={labelClassName}>
            Description
          </label>

          <textarea
            id="location-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={inputClassName}
            rows={4}
            maxLength={2000}
            placeholder="Provide additional information about this healthcare location."
            disabled={isPending}
          />
        </div>
      </section>

      {/* Address information */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Address Information
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Update the physical address of the healthcare facility.
          </p>
        </div>

        <div>
          <label htmlFor="address-line-1" className={labelClassName}>
            Address line 1 <span className="text-destructive">*</span>
          </label>

          <input
            id="address-line-1"
            value={addressLine1}
            onChange={(event) => setAddressLine1(event.target.value)}
            className={inputClassName}
            placeholder="Street address and building number"
            maxLength={200}
            required
            disabled={isPending}
          />
        </div>

        <div>
          <label htmlFor="address-line-2" className={labelClassName}>
            Address line 2
          </label>

          <input
            id="address-line-2"
            value={addressLine2}
            onChange={(event) => setAddressLine2(event.target.value)}
            className={inputClassName}
            placeholder="Apartment, suite, floor or additional address details"
            maxLength={200}
            disabled={isPending}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="location-city" className={labelClassName}>
              City <span className="text-destructive">*</span>
            </label>

            <input
              id="location-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className={inputClassName}
              placeholder="e.g. Abuja"
              maxLength={100}
              required
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="location-state" className={labelClassName}>
              State <span className="text-destructive">*</span>
            </label>

            <input
              id="location-state"
              value={state}
              onChange={(event) => setState(event.target.value)}
              className={inputClassName}
              placeholder="e.g. FCT"
              maxLength={100}
              required
              disabled={isPending}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="location-country" className={labelClassName}>
              Country <span className="text-destructive">*</span>
            </label>

            <input
              id="location-country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className={inputClassName}
              placeholder="e.g. Nigeria"
              maxLength={100}
              required
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="location-postal-code" className={labelClassName}>
              Postal code
            </label>

            <input
              id="location-postal-code"
              value={postalCode}
              onChange={(event) => setPostalCode(event.target.value)}
              className={inputClassName}
              placeholder="Postal or ZIP code"
              maxLength={30}
              disabled={isPending}
            />
          </div>
        </div>
      </section>

      {/* Contact information */}
      <section className="space-y-5 rounded-xl border border-border bg-background p-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Contact Information
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Update the optional contact details for this healthcare facility.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="location-phone" className={labelClassName}>
              Phone number
            </label>

            <input
              id="location-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={inputClassName}
              placeholder="e.g. +234 800 000 0000"
              maxLength={30}
              disabled={isPending}
            />
          </div>

          <div>
            <label htmlFor="location-email" className={labelClassName}>
              Email address
            </label>

            <input
              id="location-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClassName}
              placeholder="e.g. contact@example.com"
              maxLength={254}
              disabled={isPending}
            />
          </div>
        </div>
      </section>

      {/* Current status */}
      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <p className="text-sm font-medium text-foreground">
          Current location status: {location ? "Managed separately" : ""}
        </p>

        <p className="mt-1 text-sm text-muted-foreground">
          Editing this information does not change the location&apos;s active or
          inactive status.
        </p>
      </div>

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.push(`/admin/locations/${location.id}`)}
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
