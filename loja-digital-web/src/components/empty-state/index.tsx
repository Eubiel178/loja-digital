import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type EmptyStateProps = { title: string; description?: string; action?: ReactNode; className?: string };

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "animate-enter flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-12 text-center",
        className,
      )}
    >
      <h2 className="text-xl font-semibold text-text">{title}</h2>
      {description && <p className="max-w-md text-text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
