import Link from "next/link";
import { FiBell, FiChevronDown, FiMenu } from "react-icons/fi";

import { getAdminSession } from "@/lib/auth/session";
import LogoutButton from "./logout-button";

interface AdminHeaderProps {
  title: string;
  breadcrumb?: string;
}

export default async function AdminHeader({
  title,
  breadcrumb = "Administration",
}: AdminHeaderProps) {
  const session = await getAdminSession();
  
  if (!session) {
    return null;
  }
  
  return (
    <header className="flex h-20 items-center justify-between border-b border-border bg-brand-white px-6">
      {/* Page title */}
      <div>
        <div className="mb-1 flex items-center gap-2 text-xs text-brand-grey">
          <Link href="/admin/dashboard" className="hover:text-primary">
            {breadcrumb}
          </Link>
          <span>/</span>
          <span className="text-foreground">{title}</span>
        </div>
        
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-5">
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-brand-grey transition hover:bg-muted hover:text-primary"
        >
          <FiBell size={20} />
          
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-secondary" />
        </button>
        
        {/* Administrator profile */}
        <div className="flex items-center gap-3 border-l border-border pl-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
            {session.user.name.charAt(0).toUpperCase()}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-foreground">
              {session.user.name}
            </p>
            <p className="text-xs capitalize text-brand-grey">
              {session.user.role}
            </p>
          </div>

          <FiChevronDown
            size={16}
            className="hidden text-brand-grey sm:block"
          />
        </div>

        <LogoutButton />
      </div>
    </header>
  );
}
