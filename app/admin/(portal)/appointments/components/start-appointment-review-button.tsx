"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FiPlay } from "react-icons/fi";

import { startAppointmentReview } from "../actions/start-appointment-review";

interface StartAppointmentReviewButtonProps {
  appointmentId: string;
}

export default function StartAppointmentReviewButton({
  appointmentId,
}: StartAppointmentReviewButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleStartReview() {
    setError(null);

    startTransition(async () => {
      const result = await startAppointmentReview(appointmentId);

      if (!result.success) {
        setError(result.message);
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleStartReview}
        disabled={isPending}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <FiPlay size={15} />
        {isPending ? "Starting Review..." : "Start Review"}
      </button>

      {error && (
        <p role="alert" className="max-w-xs text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
