import { cva } from "class-variance-authority";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const alertVariants = cva("rounded-md border-l-4 p-4 text-sm", {
  variants: {
    tone: {
      info: "border-info bg-info-soft text-info",
      success: "border-success bg-success-soft text-success",
      warning: "border-warning bg-warning-soft text-warning",
      danger: "border-danger bg-danger-soft text-danger",
    },
  },
});

export type AlertProps = {
  tone: "info" | "success" | "warning" | "danger";
  title?: string;
  children: ReactNode;
  className?: string;
};

export function Alert({ tone, title, children, className }: AlertProps) {
  const urgent = tone === "danger" || tone === "warning";
  return (
    <div role={urgent ? "alert" : "status"} className={cn(alertVariants({ tone }), className)}>
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
