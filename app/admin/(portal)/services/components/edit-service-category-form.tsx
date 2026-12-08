"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { updateServiceCategory } from "../actions/update-service-category";

type ServiceCategory = {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
};

interface EditServiceCategoryFormProps {
  category: ServiceCategory;
  onCancel: () => void;
}

export default function EditServiceCategoryForm({
  category,
  onCancel,
}: EditServiceCategoryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder));
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const parsedSortOrder = Number(sortOrder);

    if (!Number.isInteger(parsedSortOrder) || parsedSortOrder < 0) {
      setError("Display order must be a non-negative whole number.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateServiceCategory({
          categoryId: category.id,
          name,
          description,
          sortOrder: parsedSortOrder,
        });

        if (!result.success) {
          setError(result.message);
          return;
        }

        router.refresh();
        onCancel();
      } catch {
        setError("Unable to update the category. Please try again.");
      }
    });
  }

  return (
    <div className="rounded-2xl border border-border bg-background p-6 shadow-2xl">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-foreground">
          Edit service category
        </h2>
        
        <p className="mt-1 text-sm text-muted-foreground">
          Update the details of this healthcare service category.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="edit-category-name"
            className="text-sm font-medium text-foreground"
          >
            Category name <span className="text-destructive">*</span>
          </label>

          <input
            id="edit-category-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            disabled={isPending}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="edit-category-description"
            className="text-sm font-medium text-foreground"
          >
            Description
          </label>

          <textarea
            id="edit-category-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={2000}
            rows={4}
            disabled={isPending}
            className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-60"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="edit-category-sort-order"
            className="text-sm font-medium text-foreground"
          >
            Display order
          </label>

          <input
            id="edit-category-sort-order"
            type="number"
            min="0"
            step="1"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-60 sm:max-w-xs"
          />

          <p className="text-xs text-muted-foreground">
            Lower numbers appear first. Categories with the same number are
            ordered alphabetically.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isPending || !name.trim()}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
