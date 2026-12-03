"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

export default function LogoutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogout() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setErrorMessage("Unable to sign out. Please try again.");
        setIsLoading(false);
        return;
      }

      router.replace("/admin/login");
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div>
      {errorMessage && (
        <p role="alert" className="mb-2 text-sm text-danger">
          {errorMessage}
        </p>
      )}

      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoading}
        className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-brand-white transition hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Signing out..." : "Sign Out"}
      </button>
    </div>
  );
}
