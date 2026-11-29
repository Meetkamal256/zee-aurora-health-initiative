"use client";

import { FiMenu } from "react-icons/fi";

import { useAdminSidebar } from "./admin-sidebar-provider";

export default function AdminMenuButton() {
  const { toggleSidebar, isSidebarOpen } = useAdminSidebar();

  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={
        isSidebarOpen ? "Close navigation menu" : "Open navigation menu"
      }
      aria-expanded={isSidebarOpen}
      aria-controls="admin-sidebar"
      className="rounded-lg p-2 text-brand-grey transition hover:bg-muted hover:text-primary md:hidden"
    >
      <FiMenu size={22} />
    </button>
  );
}
