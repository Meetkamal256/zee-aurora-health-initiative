import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";

import LoginForm from "./login-form";
import { getAdminSession } from "@/lib/auth/session";

const features = [
  "Manage appointments",
  "Respond to enquiries",
  "Update healthcare services",
  "Manage authorised users",
];

async function AdminLoginContent() {
  const session = await getAdminSession();

  if (session) {
    redirect("/admin/dashboard");
  }

  return (
    <main className="flex min-h-screen bg-background">
      {/* Left branding panel */}
      <section className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-admin-sidebar p-10 text-brand-white lg:flex xl:p-14">
        {/* Decorative background elements */}
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-brand-white/10" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-brand-white/10" />
        <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-secondary" />

        <div className="relative z-10">
          <Image
            src="/brand/logo-white-horizontal-1.png"
            alt="Zee Aurora Health Initiative"
            width={320}
            height={86}
            priority
            className="h-auto w-64 object-contain object-left"
          />

          <div className="mt-12 inline-flex rounded-full border border-brand-white/40 bg-brand-white/10 px-4 py-2 text-sm font-medium">
            Admin Portal
          </div>

          <h2 className="mt-8 text-3xl font-bold tracking-tight xl:text-4xl">
            Welcome Back
          </h2>

          <p className="mt-4 max-w-sm text-base leading-7 text-brand-white/85">
            Sign in to the ZAHI admin portal to manage appointments, enquiries,
            healthcare services and more.
          </p>
        </div>

        <div className="relative z-10 space-y-6">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-white/20 bg-brand-white/10 text-lg">
                ✓
              </span>
              <span className="text-sm font-medium sm:text-base">
                {feature}
              </span>
            </div>
          ))}

          <p className="pt-8 text-xs text-brand-white/60">
            Zee Aurora Health Initiative · The Healing Dawn
          </p>
        </div>
      </section>

      {/* Right login panel */}
      <section className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-6 py-12 sm:px-10 lg:px-12">
        {/* Decorative corner accent */}
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/10" />

        <div className="relative z-10 w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-12 lg:hidden">
            <Image
              src="/brand/logo-colored-horizontal-1.svg"
              alt="Zee Aurora Health Initiative"
              width={280}
              height={75}
              priority
              className="h-auto w-56 object-contain object-left"
            />
          </div>

          <div className="mb-9">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-primary">
              Admin Portal
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Admin Login
            </h1>

            <p className="mt-3 text-sm leading-6 text-brand-grey sm:text-base">
              Access the ZAHI admin dashboard.
            </p>
          </div>

          <LoginForm />

          <div className="mt-8 border-t border-border pt-6 text-center">
            <p className="text-xs leading-5 text-brand-grey">
              This portal is restricted to authorised ZAHI personnel.
              Unauthorised access is prohibited.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <p className="text-sm text-brand-grey">Checking your session...</p>
        </main>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}
