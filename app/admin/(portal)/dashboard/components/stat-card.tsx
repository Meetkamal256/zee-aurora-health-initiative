import type { IconType } from "react-icons";

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  icon: IconType;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-brand-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-brand-grey">{title}</p>
          
          <h3 className="mt-2 text-3xl font-semibold text-foreground">
            {value}
          </h3>
        </div>
        
        <div className="rounded-lg bg-primary/10 p-3 text-primary">
          <Icon size={22} />
        </div>
      </div>
      
      <p className="mt-4 text-xs text-brand-grey">{description}</p>
    </div>
  );
}
