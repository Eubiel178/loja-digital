import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PriceTag } from "@/components/price-tag";

describe("PriceTag", () => {
  it("formata centavos em reais", () => {
    render(<PriceTag cents={12990} />);
    expect(screen.getByText(/R\$\s?129,90/)).toBeInTheDocument();
  });
});
