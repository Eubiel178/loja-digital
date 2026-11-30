import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const stackVariants = cva("flex", {
  variants: {
    gap: { 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4", 6: "gap-6", 8: "gap-8" },
    direction: { column: "flex-col", row: "flex-row" },
  },
  defaultVariants: { gap: 4, direction: "column" },
});

export type StackProps = ComponentProps<"div"> & VariantProps<typeof stackVariants>;

export function Stack({ gap, direction, className, ...props }: StackProps) {
  return <div className={cn(stackVariants({ gap, direction }), className)} {...props} />;
}
