import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("text-lg font-semibold text-text", className)} {...props} />;
}
