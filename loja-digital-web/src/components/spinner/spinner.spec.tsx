import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Spinner } from "@/components/spinner";

describe("Spinner", () => {
  it("expoe status acessivel e tamanho", () => {
    render(<Spinner size="lg" />);
    expect(screen.getByRole("status", { name: "Carregando" })).toHaveClass("size-10");
  });
});
