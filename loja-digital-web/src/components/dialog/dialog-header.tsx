import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}
