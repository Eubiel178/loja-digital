import type { ReactNode } from "react";

export type EmptyStateProps = { title: string; description?: string; action?: ReactNode };

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border p-10 text-center">
      <h2 className="text-lg font-semibold text-text">{title}</h2>
      {description && <p className="max-w-md text-text-muted">{description}</p>}
      {action}
    </div>
  );
}
