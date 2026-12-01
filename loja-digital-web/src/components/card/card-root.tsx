import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const cardVariants = cva("rounded-lg border border-border bg-surface shadow-sm transition", {
  variants: {
    interactive: {
      true: "hover:-translate-y-0.5 hover:shadow-md",
      false: "",
    },
  },
  defaultVariants: { interactive: false },
});

export type CardProps = ComponentProps<"div"> & VariantProps<typeof cardVariants>;

export function CardRoot({ className, interactive, ...props }: CardProps) {
  return <div className={cn(cardVariants({ interactive }), className)} {...props} />;
}
