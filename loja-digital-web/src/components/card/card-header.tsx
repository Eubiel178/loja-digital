import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-0", className)} {...props} />;
}
