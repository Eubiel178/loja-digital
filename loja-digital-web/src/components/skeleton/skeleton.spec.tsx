import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Skeleton } from "@/components/skeleton";

describe("Skeleton", () => {
  it("aplica className e fica oculto para leitores de tela", () => {
    const { container } = render(<Skeleton className="h-4 w-20" />);
    expect(container.firstChild).toHaveClass("h-4", "w-20", "animate-pulse");
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});
