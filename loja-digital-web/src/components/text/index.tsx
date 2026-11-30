import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/cn";

const variants = {
  body: "text-base text-text",
  muted: "text-base text-text-muted",
  small: "text-sm text-text-muted",
} as const;

export type TextProps = ComponentProps<"p"> & { variant?: keyof typeof variants; as?: ElementType };

export function Text({ variant = "body", as: Tag = "p", className, ...props }: TextProps) {
  return <Tag className={cn(variants[variant], className)} {...props} />;
}
