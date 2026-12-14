"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { updateProfessionalProfile } from "../actions";

type MessageType = "success" | "error";

interface ProfessionalProfileEditFormProps {
  professional: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    email: string | null;
    phone: string | null;
    specialty: string | null;
    bio: string | null;
    image: string | null;
  };
  canUploadImage: boolean;
}

export function ProfessionalProfileEditForm({
  professional,
  canUploadImage,
}: ProfessionalProfileEditFormProps) {
  const [firstName, setFirstName] = useState(professional.firstName);
  const [lastName, setLastName] = useState(professional.lastName);
  const [jobTitle, setJobTitle] = useState(professional.jobTitle);
  const [email, setEmail] = useState(professional.email ?? "");
  const [phone, setPhone] = useState(professional.phone ?? "");
  const [specialty, setSpecialty] = useState(professional.specialty ?? "");
  const [bio, setBio] = useState(professional.bio ?? "");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("success");

  const imageInputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();

  function clearSelectedImage() {
    setSelectedImage(null);
    setImagePreview(null);
    setImageError("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setImageError("Only JPEG, PNG and WebP images are allowed.");
      setSelectedImage(null);
      setImagePreview(null);
      event.target.value = "";
      return;
    }

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setImageError(
        "Image must be greater than 0 bytes and no larger than 5 MB.",
      );
      setSelectedImage(null);
      setImagePreview(null);
      event.target.value = "";
      return;
    }

    setImageError("");
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  useEffect(() => {
    if (!imagePreview) return;

    return () => {
      URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    if (!formMessage || messageType !== "success") return;

    const timeoutId = window.setTimeout(() => {
      setFormMessage("");
    }, 5000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [formMessage, messageType]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormMessage("");

    try {
      let imageKey: string | null = null;

      // Upload a replacement image when one has been selected.
      if (selectedImage) {
        const formData = new FormData();
        formData.append("file", selectedImage);

        const uploadResponse = await fetch(
          "/api/admin/healthcare-professionals/image",
          {
            method: "POST",
            body: formData,
          },
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(uploadResult.error || "Image upload failed.");
        }

        imageKey = uploadResult.key;
      }

      const result = await updateProfessionalProfile({
        professionalId: professional.id,
        firstName,
        lastName,
        jobTitle,
        email,
        phone,
        specialty,
        bio,
        imageKey,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      setMessageType("success");
      setFormMessage(result.message);

      // Clear the selected replacement preview.
      clearSelectedImage();

      router.push("/admin/healthcare-professionals");
      router.refresh();
    } catch (error) {
      setMessageType("error");
      setFormMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const displayedImage = imagePreview || professional.image;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Professional Information
        </h2>

        <p className="mt-1 text-sm text-brand-grey">
          Update this healthcare professional&apos;s basic profile information.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="edit-firstName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            First Name *
          </label>

          <input
            id="edit-firstName"
            name="firstName"
            type="text"
            required
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="edit-lastName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Last Name *
          </label>

          <input
            id="edit-lastName"
            name="lastName"
            type="text"
            required
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="edit-jobTitle"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Job Title *
          </label>

          <input
            id="edit-jobTitle"
            name="jobTitle"
            type="text"
            required
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="edit-specialty"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Specialty
          </label>

          <input
            id="edit-specialty"
            name="specialty"
            type="text"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="edit-email"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Email Address
          </label>

          <input
            id="edit-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="edit-phone"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Phone Number
          </label>

          <input
            id="edit-phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="edit-bio"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Biography
        </label>

        <textarea
          id="edit-bio"
          name="bio"
          rows={5}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          disabled={isSubmitting}
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
        />
      </div>

      {canUploadImage && (
        <div>
          <label
            htmlFor="edit-image"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Profile Image
          </label>

          {displayedImage && (
            <div className="mb-4">
              <Image
                src={displayedImage}
                alt="Professional profile"
                width={128}
                height={128}
                unoptimized
                className="h-32 w-32 rounded-lg border border-border object-cover"
              />

              <p className="mt-2 text-xs text-brand-grey">
                {imagePreview
                  ? "Replacement image preview"
                  : "Current profile image"}
              </p>
            </div>
          )}

          <label
            htmlFor="edit-image"
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-8 text-center transition ${
              isSubmitting
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer hover:border-primary hover:bg-primary/10"
            }`}
          >
            <span className="mb-2 text-2xl text-primary">↑</span>

            <span className="break-all text-sm font-semibold text-foreground">
              {selectedImage
                ? selectedImage.name
                : "Select an image from your device"}
            </span>

            <span className="mt-1 text-xs text-brand-grey">
              {selectedImage
                ? "Click to choose a different image"
                : "Click here to browse your images"}
            </span>

            <span className="mt-3 rounded-md bg-primary px-4 py-2 text-sm font-medium text-brand-white!">
              Choose image
            </span>
          </label>

          <input
            ref={imageInputRef}
            id="edit-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isSubmitting}
            onChange={handleImageChange}
            className="sr-only"
          />

          {imageError && (
            <p className="mt-2 text-sm text-danger" role="alert">
              {imageError}
            </p>
          )}

          {imagePreview && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={clearSelectedImage}
              className="mt-3 text-sm font-medium text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel image replacement
            </button>
          )}

          <p className="mt-2 text-xs text-brand-grey">
            Accepted formats: JPEG, PNG and WebP. Maximum size: 5 MB.
          </p>
        </div>
      )}

      {formMessage && (
        <div
          className={`rounded-lg border p-4 text-sm ${
            messageType === "success"
              ? "border-success/30 bg-success-muted text-success"
              : "border-danger/30 bg-danger-muted text-danger"
          }`}
          role={messageType === "success" ? "status" : "alert"}
          aria-live="polite"
        >
          {formMessage}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-brand-white! transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
