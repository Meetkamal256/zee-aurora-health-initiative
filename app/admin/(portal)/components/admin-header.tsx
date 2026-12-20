import Link from "next/link";
import { FiBell } from "react-icons/fi";

import AdminHeaderActions from "./admin-header-actions";
import AdminMenuButton from "./admin-menu-button";

interface AdminHeaderProps {
  title: string;
  breadcrumb?: string;
  user: {
    name: string;
    role: string;
  };
}

export default function AdminHeader({
  title,
  breadcrumb = "Administration",
  user,
}: AdminHeaderProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-border bg-brand-white px-4 sm:px-6">
      {/* Page title and mobile menu */}
      <div className="flex min-w-0 items-center gap-3">
        <AdminMenuButton />
        
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2 text-xs text-brand-grey">
            <Link href="/admin/dashboard" className="hover:text-primary">
              {breadcrumb}
            </Link>
            <span>/</span>
            <span className="truncate text-foreground">{title}</span>
          </div>
          
          <h1 className="truncate text-lg font-semibold text-foreground sm:text-xl">
            {title}
          </h1>
        </div>
      </div>
      
      {/* Header actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-5">
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-brand-grey transition hover:bg-muted hover:text-primary"
        >
          <FiBell size={20} />
          
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-secondary" />
        </button>
        
        <div className="border-l border-border pl-2 sm:pl-5">
          <AdminHeaderActions name={user.name} role={user.role} />
        </div>
      </div>
    </header>
  );
}
