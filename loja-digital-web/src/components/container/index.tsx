import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const containerVariants = cva("mx-auto w-full px-4 sm:px-6", {
  variants: { size: { md: "max-w-3xl", lg: "max-w-5xl", xl: "max-w-7xl" } },
  defaultVariants: { size: "lg" },
});

export type ContainerProps = ComponentProps<"div"> & VariantProps<typeof containerVariants>;

export function Container({ size, className, ...props }: ContainerProps) {
  return <div className={cn(containerVariants({ size }), className)} {...props} />;
}
