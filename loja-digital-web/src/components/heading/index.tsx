import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/cn";

const sizes = {
  1: "text-4xl font-bold tracking-tight",
  2: "text-3xl font-bold tracking-tight",
  3: "text-2xl font-semibold",
  4: "text-xl font-semibold",
} as const;

export type HeadingProps = ComponentProps<"h1"> & { level: 1 | 2 | 3 | 4; as?: ElementType };

export function Heading({ level, as, className, ...props }: HeadingProps) {
  const Tag: ElementType = as ?? `h${level}`;
  return <Tag className={cn("text-text", sizes[level], className)} {...props} />;
}
