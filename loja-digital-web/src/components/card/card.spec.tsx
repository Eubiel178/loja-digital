import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card } from "@/components/card";

describe("Card", () => {
  it("renderiza todas as partes", () => {
    render(
      <Card.Root data-testid="card">
        <Card.Header>
          <Card.Title>Titulo</Card.Title>
          <Card.Description>Desc</Card.Description>
        </Card.Header>
        <Card.Content>Corpo</Card.Content>
        <Card.Footer>Rodape</Card.Footer>
      </Card.Root>,
    );
    expect(screen.getByRole("heading", { name: "Titulo" })).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByText("Corpo")).toBeInTheDocument();
    expect(screen.getByText("Rodape")).toBeInTheDocument();
    expect(screen.getByTestId("card")).toHaveClass("border-border");
  });
});
