"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

interface AdminSidebarContextType {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

const AdminSidebarContext = createContext<AdminSidebarContextType | null>(null);

export function AdminSidebarProvider({ children }: { children: ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  function toggleSidebar() {
    setIsSidebarOpen((current) => !current);
  }
  
  function closeSidebar() {
    setIsSidebarOpen(false);
  }
  
  return (
    <AdminSidebarContext.Provider
      value={{ isSidebarOpen, toggleSidebar, closeSidebar }}
    >
      {children}
    </AdminSidebarContext.Provider>
  );
}

export function useAdminSidebar() {
  const context = useContext(AdminSidebarContext);
  
  if (!context) {
    throw new Error("useAdminSidebar must be used within AdminSidebarProvider");
  }
  
  return context;
}
