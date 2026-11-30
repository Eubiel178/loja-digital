import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Container } from "@/components/container";

describe("Container", () => {
  it("aplica tamanho", () => {
    render(<Container size="xl">x</Container>);
    expect(screen.getByText("x")).toHaveClass("max-w-7xl");
  });
});
