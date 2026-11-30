"use client";

import { useState } from "react";

import Pagination from "../../components/pagination";
import AppointmentsTable from "./appointments-table";
import { sampleAppointments } from "../data/data";

export default function AppointmentsList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  const totalItems = sampleAppointments.length;
  
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  
  const currentAppointments = sampleAppointments.slice(startIndex, endIndex);

  function handlePageChange(page: number) {
    setCurrentPage(page);
  }

  function handlePageSizeChange(size: number) {
    setPageSize(size);
    setCurrentPage(1);
  }
  
  return (
    <div className="space-y-4">
      <AppointmentsTable appointments={currentAppointments} />
      
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>
  );
}
