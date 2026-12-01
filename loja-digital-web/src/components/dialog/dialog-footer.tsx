import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex justify-end gap-2", className)} {...props} />;
}
