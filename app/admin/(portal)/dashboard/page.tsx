import { Suspense } from "react";

import { requireAdminSession } from "@/lib/auth/session";
import LogoutButton from "../components/logout-button";

async function AdminDashboardContent() {
  const session = await requireAdminSession();
  
  return (
    <main className="min-h-screen p-8">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      
      <p className="mt-4 text-gray-600">Welcome, {session.user.name}.</p>
      
      <p className="mt-2 text-sm text-gray-500">Role: {session.user.role}</p>
      <LogoutButton />
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-white">
          <p className="text-sm text-gray-500">Loading admin dashboard...</p>
        </main>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
