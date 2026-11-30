import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type InputProps = ComponentProps<"input"> & { invalid?: boolean };

export function Input({ invalid, className, ref, ...props }: InputProps) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn("field-control", className)} {...props} />;
}
