import { Suspense } from "react";

import { requireAdminSession } from "@/lib/auth/session";
import AdminSidebar from "./components/admin-sidebar";

interface AdminPortalLayoutProps {
  children: React.ReactNode;
}

async function ProtectedAdminContent({ children }: AdminPortalLayoutProps) {
  await requireAdminSession();

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function AdminPortalLayout({
  children,
}: AdminPortalLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-sm text-brand-grey">
            Loading administration portal...
          </p>
        </div>
      }
    >
      <ProtectedAdminContent>{children}</ProtectedAdminContent>
    </Suspense>
  );
}
