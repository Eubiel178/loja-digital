import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = ComponentProps<"select"> & { invalid?: boolean };

export function Select({ invalid, className, ref, ...props }: SelectProps) {
  return <select ref={ref} aria-invalid={invalid || undefined} className={cn("field-control", className)} {...props} />;
}
