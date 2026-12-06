"use client";

import { createProfessional } from "../actions";
import { useEffect, useRef, useState } from "react";

type MessageType = "success" | "error";

export default function ProfessionalForm() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [bio, setBio] = useState("");
  
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("success");
  
  const imageInputRef = useRef<HTMLInputElement>(null);
  
  function clearImage() {
    setSelectedImage(null);
    setImagePreview(null);
    setImageError("");
    
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }
  
  function resetForm() {
    setFirstName("");
    setLastName("");
    setJobTitle("");
    setEmail("");
    setPhone("");
    setSpecialty("");
    setBio("");
    
    clearImage();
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
  
  // Automatically dismiss success messages after five seconds.
  // Error messages remain visible until the next submission attempt.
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
      
      // Upload the selected image to Cloudflare R2.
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
      
      // Save the professional's information in the database.
      const result = await createProfessional({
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
      
      // Show success feedback before clearing the form fields.
      setMessageType("success");
      setFormMessage(
        result.message || "Healthcare professional created successfully.",
      );
      
      resetForm();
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
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Professional Information
        </h2>
        
        <p className="mt-1 text-sm text-brand-grey">
          Enter the professional&apos;s basic profile information.
        </p>
      </div>
      
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="firstName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            First Name *
          </label>
          
          <input
            id="firstName"
            name="firstName"
            type="text"
            required
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        
        <div>
          <label
            htmlFor="lastName"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Last Name *
          </label>
          
          <input
            id="lastName"
            name="lastName"
            type="text"
            required
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        
        <div>
          <label
            htmlFor="jobTitle"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Job Title *
          </label>
          
          <input
            id="jobTitle"
            name="jobTitle"
            type="text"
            required
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="specialty"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Specialty
          </label>

          <input
            id="specialty"
            name="specialty"
            type="text"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Email Address
          </label>

          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-2 block text-sm font-medium text-foreground"
          >
            Phone Number
          </label>

          <input
            id="phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="bio"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Biography
        </label>

        <textarea
          id="bio"
          name="bio"
          rows={5}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div>
        <label
          htmlFor="image"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          Profile Image
        </label>

        <input
          ref={imageInputRef}
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={isSubmitting}
          onChange={handleImageChange}
          className="block w-full text-sm text-brand-grey file:mr-4 file:rounded-lg file:border-0 file:bg-muted file:px-4 file:py-2 file:text-sm file:font-medium file:text-foreground"
        />

        {imageError && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {imageError}
          </p>
        )}

        {imagePreview && (
          <div className="mt-4">
            <img
              src={imagePreview}
              alt="Professional profile preview"
              className="h-32 w-32 rounded-lg border border-border object-cover"
            />

            <button
              type="button"
              disabled={isSubmitting}
              onClick={clearImage}
              className="mt-2 text-sm font-medium text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              Remove image
            </button>
          </div>
        )}
      </div>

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
          {isSubmitting ? "Creating..." : "Create Professional"}
        </button>
      </div>
    </form>
  );
}
