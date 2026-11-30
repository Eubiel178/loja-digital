import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const spinnerVariants = cva("inline-block animate-spin rounded-full border-current border-t-transparent", {
  variants: { size: { sm: "size-4 border-2", md: "size-6 border-2", lg: "size-10 border-4" } },
  defaultVariants: { size: "md" },
});

export function Spinner({
  size,
  className,
}: VariantProps<typeof spinnerVariants> & { className?: string }) {
  return <span role="status" aria-label="Carregando" className={cn(spinnerVariants({ size }), className)} />;
}
