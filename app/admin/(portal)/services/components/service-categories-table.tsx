"use client";

import EditServiceCategoryForm from "./edit-service-category-form";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateServiceCategoryStatus } from "../actions/update-service-category-status";

type ServiceCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  sortOrder: number;
  _count: {
    services: number;
  };
};

interface ServiceCategoriesTableProps {
  categories: ServiceCategory[];
}

type Feedback = {
  type: "success" | "error";
  message: string;
};

export default function ServiceCategoriesTable({
  categories,
}: ServiceCategoriesTableProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [selectedCategory, setSelectedCategory] =
    useState<ServiceCategory | null>(null);
  const [editingCategory, setEditingCategory] =
    useState<ServiceCategory | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function performStatusChange(category: ServiceCategory, isActive: boolean) {
    setFeedback(null);

    startTransition(async () => {
      try {
        const result = await updateServiceCategoryStatus(category.id, isActive);

        setFeedback({
          type: result.success ? "success" : "error",
          message: result.message,
        });

        if (result.success) {
          setSelectedCategory(null);
          router.refresh();
        }
      } catch {
        setFeedback({
          type: "error",
          message: "Unable to update the category status. Please try again.",
        });
      }
    });
  }

  function handleStatusChange(category: ServiceCategory) {
    if (category.isActive) {
      setSelectedCategory(category);
      return;
    }

    performStatusChange(category, true);
  }

  function confirmDeactivation() {
    if (!selectedCategory) return;

    performStatusChange(selectedCategory, false);
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-6 py-12 text-center">
        <h3 className="text-lg font-semibold text-foreground">
          No categories found
        </h3>

        <p className="mt-2 text-sm text-brand-grey">
          Try adjusting your search or filters.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full min-w-240 text-left text-sm">
          <thead className="border-b border-border bg-muted">
            <tr>
              <th className="px-5 py-4 font-medium text-foreground">
                Category
              </th>

              <th className="px-5 py-4 font-medium text-foreground">Slug</th>

              <th className="px-5 py-4 font-medium text-foreground">
                Services
              </th>

              <th className="px-5 py-4 font-medium text-foreground">
                Display Order
              </th>

              <th className="px-5 py-4 font-medium text-foreground">Status</th>

              <th className="px-5 py-4 font-medium text-foreground">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {categories.map((category) => (
              <tr
                key={category.id}
                className="transition-colors hover:bg-muted/50"
              >
                <td className="px-5 py-4">
                  <div>
                    <p className="font-medium text-foreground">
                      {category.name}
                    </p>

                    {category.description && (
                      <p className="mt-1 max-w-sm truncate text-xs text-brand-grey">
                        {category.description}
                      </p>
                    )}
                  </div>
                </td>

                <td className="px-5 py-4 text-brand-grey">{category.slug}</td>

                <td className="px-5 py-4 text-brand-grey">
                  {category._count.services}
                </td>

                <td className="px-5 py-4 text-brand-grey">
                  {category.sortOrder}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                      category.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {category.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFeedback(null);
                        setEditingCategory(category);
                      }}
                      disabled={isPending}
                      className="whitespace-nowrap rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(category)}
                      disabled={isPending}
                      className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        category.isActive
                          ? "border border-border text-foreground hover:border-secondary hover:bg-secondary/10"
                          : "bg-primary text-white hover:bg-secondary"
                      }`}
                    >
                      {isPending
                        ? "Updating..."
                        : category.isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Success and error notification */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className="fixed right-5 top-5 z-60 flex w-[calc(100%-2.5rem)] max-w-sm items-start gap-3 rounded-xl border border-border bg-background p-4 shadow-lg"
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              feedback.type === "success"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {feedback.type === "success" ? "✓" : "!"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              {feedback.type === "success"
                ? "Success"
                : "Unable to complete action"}
            </p>

            <p className="mt-1 text-xs leading-5 text-brand-grey">
              {feedback.message}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded-md px-1 text-lg leading-none text-brand-grey transition hover:text-foreground"
          >
            &times;
          </button>
        </div>
      )}

      {/* Edit category modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6">
          <div className="w-full max-w-2xl">
            <EditServiceCategoryForm
              category={editingCategory}
              onCancel={() => setEditingCategory(null)}
            />
          </div>
        </div>
      )}
      
      {/* Deactivation confirmation modal */}
      {selectedCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deactivate-category-title"
            aria-describedby="deactivate-category-description"
            className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="deactivate-category-title"
                  className="text-lg font-semibold text-foreground"
                >
                  Deactivate category
                </h2>

                <p
                  id="deactivate-category-description"
                  className="mt-2 text-sm leading-6 text-brand-grey"
                >
                  Are you sure you want to deactivate this healthcare service
                  category?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                disabled={isPending}
                aria-label="Close dialog"
                className="rounded-lg px-2 py-1 text-xl text-brand-grey transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                &times;
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-border bg-muted/50 p-4">
              <p className="text-sm font-semibold text-foreground">
                {selectedCategory.name}
              </p>

              <p className="mt-1 text-xs leading-5 text-brand-grey">
                This category will no longer be available when creating new
                healthcare services. Existing records will be preserved.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                disabled={isPending}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDeactivation}
                disabled={isPending}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Deactivating..." : "Deactivate category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
