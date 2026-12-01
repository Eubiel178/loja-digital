import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import {
  Gamepad2,
  Joystick,
  Puzzle,
  Rocket,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import type { ComponentProps, ComponentType } from "react";
import { cn } from "@/lib/cn";

// Deterministico por id (nunca Math.random) para nao causar mismatch de hidratacao SSR/CSR.
const ICONS: ComponentType<{ className?: string }>[] = [
  Gamepad2,
  Joystick,
  Puzzle,
  Rocket,
  Sparkles,
  Swords,
  Trophy,
  Zap,
];

const coverVariants = cva(
  "flex items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700",
  {
    variants: { size: { sm: "h-32", lg: "h-64 md:h-full md:min-h-72" } },
    defaultVariants: { size: "sm" },
  },
);

const iconSize = { sm: "size-10", lg: "size-20" } as const;

export type ProductCoverProps = Omit<ComponentProps<"div">, "children"> & {
  productId: number;
} & VariantProps<typeof coverVariants>;

export function ProductCover({
  productId,
  size = "sm",
  className,
  ...props
}: ProductCoverProps) {
  const Icon = ICONS[productId % ICONS.length];

  return (
    <div
      aria-hidden="true"
      className={cn(coverVariants({ size }), className)}
      {...props}
    >
      <Icon className={cn(iconSize[size ?? "sm"], "text-brand-50")} />
    </div>
  );
}
