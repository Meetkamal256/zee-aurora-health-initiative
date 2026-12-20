"use client";

import { useState } from "react";
import { FiChevronDown, FiLogOut, FiUser } from "react-icons/fi";

import LogoutButton from "./logout-button";

interface AdminHeaderActionsProps {
  name: string;
  role: string;
}

export default function AdminHeaderActions({
  name,
  role,
}: AdminHeaderActionsProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsProfileOpen(!isProfileOpen)}
        aria-expanded={isProfileOpen}
        aria-label="Administrator profile menu"
        className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-muted"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {initials}
        </div>
        
        <div className="hidden text-left sm:block">
          <p className="text-sm font-semibold text-foreground">{name}</p>
          <p className="text-xs capitalize text-brand-grey">{role}</p>
        </div>
        
        <FiChevronDown
          size={16}
          className={`hidden text-brand-grey transition-transform sm:block ${
            isProfileOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      
      {isProfileOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-brand-white p-2 shadow-lg">
          <div className="border-b border-border px-3 py-3">
            <p className="text-sm font-semibold text-foreground">{name}</p>
            <p className="mt-1 text-xs capitalize text-brand-grey">{role}</p>
          </div>

          <div className="py-2">
            <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-brand-grey">
              <FiUser size={16} />
              <span>Administrator</span>
            </div>

            <div className="flex items-center gap-3 px-3 py-2">
              <FiLogOut size={16} className="text-danger" />
              <LogoutButton />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
