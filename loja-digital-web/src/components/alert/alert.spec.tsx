import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Alert } from "@/components/alert";

describe("Alert", () => {
  it("danger usa role alert com titulo", () => {
    render(<Alert tone="danger" title="Falhou">Tente de novo</Alert>);
    expect(screen.getByRole("alert")).toHaveTextContent("FalhouTente de novo");
  });

  it("info usa role status", () => {
    render(<Alert tone="info">Oi</Alert>);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
