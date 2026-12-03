import { Suspense } from "react";

import { requireAdminSession } from "@/lib/auth/session";
import AdminSidebar from "./components/admin-sidebar";
import AdminLoading from "./components/admin-loading";
import { AdminSidebarProvider } from "./components/admin-sidebar-provider";

interface AdminPortalLayoutProps {
  children: React.ReactNode;
}

async function ProtectedAdminContent({ children }: AdminPortalLayoutProps) {
  await requireAdminSession();
  
  return (
    <AdminSidebarProvider>
      <div className="flex min-h-screen">
        <AdminSidebar />
        
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </AdminSidebarProvider>
  );
}

export default function AdminPortalLayout({
  children,
}: AdminPortalLayoutProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProtectedAdminContent>{children}</ProtectedAdminContent>
    </Suspense>
  );
}
