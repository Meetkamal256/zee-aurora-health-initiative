"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiGrid,
  FiCalendar,
  FiBriefcase,
  FiMessageSquare,
  FiBookOpen,
  FiAward,
  FiUsers,
  FiSettings,
} from "react-icons/fi";

const navigationItems = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: FiGrid,
  },
  {
    label: "Appointments",
    href: "/admin/appointments",
    icon: FiCalendar,
  },
  {
    label: "Services",
    href: "/admin/services",
    icon: FiBriefcase,
  },
  {
    label: "Enquiries",
    href: "/admin/enquiries",
    icon: FiMessageSquare,
  },
  {
    label: "Health Resources",
    href: "/admin/resources",
    icon: FiBookOpen,
  },
  {
    label: "Training",
    href: "/admin/training",
    icon: FiAward,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: FiUsers,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: FiSettings,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col overflow-y-auto bg-admin-sidebar text-brand-white">
      {/* Branding */}
      <div className="border-b border-brand-white/10 px-6 py-6">
        <Image
          src="/brand/logo-white-horizontal-1.png"
          alt="Zee Aurora Health Initiative"
          width={180}
          height={60}
          priority
          className="h-auto w-40 object-contain"
        />

        <p className="mt-3 text-xs tracking-wide text-brand-white/60">
          Administration Portal
        </p>
      </div>

      {/* Navigation */}
      <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-3 py-6">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg border-l-2 px-4 py-3 text-sm transition-colors ${
                isActive
                  ? "border-secondary bg-primary font-medium text-brand-white"
                  : "border-transparent text-brand-white/75 hover:bg-admin-sidebar-hover hover:text-brand-white"
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
