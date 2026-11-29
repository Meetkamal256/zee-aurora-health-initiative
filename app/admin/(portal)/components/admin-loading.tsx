import Image from "next/image";

interface AdminLoadingProps {
  message?: string;
}

export default function AdminLoading({
  message = "Preparing your dashboard",
}: AdminLoadingProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <div className="flex w-full max-w-sm flex-col items-center">
        <Image
          src="/brand/logo-colored-horizontal-1.svg"
          alt="Zee Aurora Health Initiative"
          width={200}
          height={70}
          priority
          className="mb-8 h-auto w-44 object-contain"
        />

        <h2 className="text-lg font-semibold text-foreground">
          Administration Portal
        </h2>

        <p className="mt-2 text-sm text-brand-grey">{message}</p>

        <div className="mt-7 h-1 w-40 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>

        <p className="mt-3 text-xs text-brand-grey">Please wait...</p>
      </div>
    </div>
  );
}
