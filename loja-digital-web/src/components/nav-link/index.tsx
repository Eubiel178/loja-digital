import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function NavLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        // self-start: o menu mobile usa items-stretch no <nav>, que esticaria este link
        // (inline-flex nao basta) ate a largura do drawer, inflando area clicavel e sublinhado.
        "relative inline-flex h-10 w-fit shrink-0 self-start items-center px-1 text-sm font-medium text-text",
        "after:absolute after:bottom-1 after:left-1 after:h-0.5 after:w-[calc(100%-0.5rem)] after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-(--duration-fast) after:content-['']",
        "hover:after:scale-x-100 focus-visible:after:scale-x-100",
        className,
      )}
      {...props}
    />
  );
}
