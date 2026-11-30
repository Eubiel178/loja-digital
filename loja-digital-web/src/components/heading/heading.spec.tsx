import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Heading } from "@/components/heading";

describe("Heading", () => {
  it("usa h<level> por padrao", () => {
    render(<Heading level={2}>Oi</Heading>);
    expect(screen.getByRole("heading", { level: 2, name: "Oi" })).toBeInTheDocument();
  });

  it("as sobrescreve a tag mantendo o estilo", () => {
    render(<Heading level={1} as="h3" className="mt-2">Oi</Heading>);
    expect(screen.getByRole("heading", { level: 3 })).toHaveClass("text-4xl", "mt-2");
  });
});
