import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-sm text-text-muted", className)} {...props} />;
}
