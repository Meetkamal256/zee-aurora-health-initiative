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
  FiX,
  FiUserCheck,
  FiClock,
  FiFileText,
  FiImage,
  FiBell,
  FiBarChart2,
  FiShield,
  FiMapPin,
  FiAlertCircle,
} from "react-icons/fi";

import { useAdminSidebar } from "./admin-sidebar-provider";

interface AdminSidebarProps {
  role: string;
}

const navigationGroups = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: FiGrid,
        roles: ["superadmin", "admin", "appointmentManager", "contentManager"],
      },
      {
        label: "Reports",
        href: "/admin/reports",
        icon: FiBarChart2,
        roles: ["superadmin", "admin", "appointmentManager", "contentManager"],
      },
    ],
  },
  {
    label: "Appointments",
    items: [
      {
        label: "Appointments",
        href: "/admin/appointments",
        icon: FiCalendar,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
    ],
  },
  {
    label: "People & Care",
    items: [
      {
        label: "Healthcare Professionals",
        href: "/admin/healthcare-professionals",
        icon: FiUserCheck,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
      {
        label: "Healthcare Locations",
        href: "/admin/locations",
        icon: FiMapPin,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
      {
        label: "Availability",
        href: "/admin/availability",
        icon: FiClock,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
      {
        label: "Availability Exceptions",
        href: "/admin/availability-exceptions",
        icon: FiAlertCircle,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
      {
        label: "Healthcare Services",
        href: "/admin/services",
        icon: FiBriefcase,
        roles: ["superadmin", "admin"],
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Enquiries",
        href: "/admin/enquiries",
        icon: FiMessageSquare,
        roles: ["superadmin", "admin"],
      },
    ],
  },
  {
    label: "Programmes",
    items: [
      {
        label: "Training",
        href: "/admin/training",
        icon: FiAward,
        roles: ["superadmin", "admin", "contentManager"],
      },
    ],
  },
  {
    label: "Content Management",
    items: [
      {
        label: "Health Resources",
        href: "/admin/resources",
        icon: FiBookOpen,
        roles: ["superadmin", "admin", "contentManager"],
      },
      {
        label: "Website Content",
        href: "/admin/content",
        icon: FiFileText,
        roles: ["superadmin", "admin", "contentManager"],
      },
      {
        label: "Media Library",
        href: "/admin/media",
        icon: FiImage,
        roles: ["superadmin", "admin", "contentManager"],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Notifications & Jobs",
        href: "/admin/notifications",
        icon: FiBell,
        roles: ["superadmin", "admin"],
      },
      {
        label: "Admin Users",
        href: "/admin/users",
        icon: FiUsers,
        roles: ["superadmin"],
      },
      {
        label: "Audit Logs",
        href: "/admin/audit-logs",
        icon: FiShield,
        roles: ["superadmin", "admin"],
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: FiSettings,
        roles: ["superadmin", "admin", "appointmentManager"],
      },
    ],
  },
];

export default function AdminSidebar({ role }: AdminSidebarProps) {
  const pathname = usePathname();
  const { isSidebarOpen, closeSidebar } = useAdminSidebar();
  
  const visibleNavigationGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0);
  
  return (
    <>
      {/* Mobile backdrop */}
      {isSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-brand-black/50 md:hidden"
        />
      )}
      
      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col overflow-y-auto bg-admin-sidebar text-brand-white transition-transform duration-300 md:sticky md:top-0 md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Branding */}
        <div className="flex items-center justify-between border-b border-brand-white/10 px-6 py-6">
          <div>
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
          
          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-brand-white hover:bg-admin-sidebar-hover md:hidden"
          >
            <FiX size={20} />
          </button>
        </div>
        
        {/* Navigation */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-6 px-3 py-6"
        >
          {visibleNavigationGroups.map((group) => (
            <div key={group.label}>
              <h2 className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-brand-white/40">
                {group.label}
              </h2>
              
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeSidebar}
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
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
