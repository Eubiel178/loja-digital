import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const layoutGroupVariants = cva("flex", {
  variants: {
    gap: { 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4", 6: "gap-6", 8: "gap-8" },
    direction: { column: "flex-col", row: "flex-row" },
  },
  defaultVariants: { gap: 4, direction: "column" },
});

export type LayoutGroupProps = ComponentProps<"div"> & VariantProps<typeof layoutGroupVariants>;

export function LayoutGroup({ gap, direction, className, ...props }: LayoutGroupProps) {
  return <div className={cn(layoutGroupVariants({ gap, direction }), className)} {...props} />;
}
