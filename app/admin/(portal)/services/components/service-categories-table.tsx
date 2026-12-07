"use client";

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

export default function ServiceCategoriesTable({
  categories,
}: ServiceCategoriesTableProps) {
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
    <div className="overflow-x-auto rounded-xl border border-border bg-background">
      <table className="w-full min-w-200 text-left text-sm">
        <thead className="border-b border-border bg-muted">
          <tr>
            <th className="px-5 py-4 font-medium text-foreground">Category</th>
            
            <th className="px-5 py-4 font-medium text-foreground">Slug</th>
            
            <th className="px-5 py-4 font-medium text-foreground">Services</th>
            
            <th className="px-5 py-4 font-medium text-foreground">
              Display Order
            </th>
            
            <th className="px-5 py-4 font-medium text-foreground">Status</th>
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
                  <p className="font-medium text-foreground">{category.name}</p>
                  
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
