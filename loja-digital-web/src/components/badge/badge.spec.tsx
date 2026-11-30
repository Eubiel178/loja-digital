import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/components/badge";

describe("Badge", () => {
  it("aplica tom", () => {
    render(<Badge tone="success">Pago</Badge>);
    expect(screen.getByText("Pago")).toHaveClass("bg-success-soft");
  });
});
