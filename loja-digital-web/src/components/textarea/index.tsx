import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = ComponentProps<"textarea"> & { invalid?: boolean };

export function Textarea({ invalid, className, ref, ...props }: TextareaProps) {
  return (
    <textarea ref={ref} aria-invalid={invalid || undefined} className={cn("field-control min-h-24", className)} {...props} />
  );
}
