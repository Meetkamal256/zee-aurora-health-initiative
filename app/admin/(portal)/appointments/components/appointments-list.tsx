"use client";

import { useState } from "react";

import Pagination from "../../components/pagination";
import AppointmentFilters from "./appointment-filters";
import AppointmentStatusTabs, {
  type AppointmentStatusFilter,
} from "./appointment-status-tabs";
import AppointmentsTable from "./appointments-table";
import { sampleAppointments } from "../data/data";

export default function AppointmentsList() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [activeStatus, setActiveStatus] =
    useState<AppointmentStatusFilter>("all");
  
  const [search, setSearch] = useState("");
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  
  // Convert the date input value into the sample data format.
  function formatDate(dateValue: string) {
    const [year, month, day] = dateValue.split("-");
    
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    
    return `${day} ${months[Number(month) - 1]} ${year}`;
  }

  // Apply all selected filters.
  const filteredAppointments = sampleAppointments.filter((appointment) => {
    const matchesStatus =
      activeStatus === "all" || appointment.status === activeStatus;

    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      searchTerm === "" ||
      [
        appointment.reference,
        appointment.patientName,
        appointment.patientEmail,
        appointment.patientPhone,
      ].some((value) => value.toLowerCase().includes(searchTerm));

    const matchesService = service === "" || appointment.service === service;

    const matchesDate =
      date === "" || appointment.requestedDate === formatDate(date);

    return matchesStatus && matchesSearch && matchesService && matchesDate;
  });

  // Calculate pagination using the filtered records.
  const totalItems = filteredAppointments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  const currentAppointments = filteredAppointments.slice(startIndex, endIndex);

  function handleStatusChange(status: AppointmentStatusFilter) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleServiceChange(value: string) {
    setService(value);
    setCurrentPage(1);
  }

  function handleDateChange(value: string) {
    setDate(value);
    setCurrentPage(1);
  }

  function handleClearFilters() {
    setSearch("");
    setService("");
    setDate("");
    setCurrentPage(1);
  }

  function handlePageChange(page: number) {
    setCurrentPage(page);
  }

  function handlePageSizeChange(size: number) {
    setPageSize(size);
    setCurrentPage(1);
  }

  return (
    <div className="space-y-4">
      <AppointmentStatusTabs
        activeStatus={activeStatus}
        onStatusChange={handleStatusChange}
      />

      <AppointmentFilters
        search={search}
        service={service}
        date={date}
        onSearchChange={handleSearchChange}
        onServiceChange={handleServiceChange}
        onDateChange={handleDateChange}
        onClear={handleClearFilters}
      />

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
