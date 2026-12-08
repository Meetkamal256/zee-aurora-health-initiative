"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { createServiceCategory } from "../actions/create-service-category";

interface CreateServiceCategoryFormProps {
  onCancel: () => void;
}

export default function CreateServiceCategoryForm({
  onCancel,
}: CreateServiceCategoryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [error, setError] = useState("");
  
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    
    startTransition(async () => {
      const result = await createServiceCategory({
        name,
        description,
        sortOrder: Number(sortOrder),
      });
      
      if (!result.success) {
        setError(result.message);
        return;
      }
      
      router.refresh();
      onCancel();
    });
  }
  
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-foreground">
          Create service category
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a category to organise ZAHI healthcare services.
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="category-name"
            className="text-sm font-medium text-foreground"
          >
            Category name <span className="text-destructive">*</span>
          </label>
          
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. General Healthcare"
            maxLength={100}
            required
            disabled={isPending}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
          />
        </div>
        
        <div className="space-y-2">
          <label
            htmlFor="category-description"
            className="text-sm font-medium text-foreground"
          >
            Description
          </label>
          
          <textarea
            id="category-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Briefly describe the services in this category..."
            maxLength={2000}
            rows={4}
            disabled={isPending}
            className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
          />
        </div>
        
        <div className="space-y-2">
          <label
            htmlFor="category-sort-order"
            className="text-sm font-medium text-foreground"
          >
            Display order
          </label>
          
          <input
            id="category-sort-order"
            type="number"
            min="0"
            step="1"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            disabled={isPending}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-60 sm:max-w-xs"
          />
          
          <p className="text-xs text-muted-foreground">
            ordered alphabetically.
          </p>
        </div>
            Lower numbers appear first. Categories with the same number are
        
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
            {isPending ? "Creating..." : "Create category"}
          </button>
        </div>
      </form>
    </div>
  );
}
