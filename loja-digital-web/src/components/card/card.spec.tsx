import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/card";

describe("Card", () => {
  it("renderiza todas as partes", () => {
    render(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Titulo</CardTitle>
          <CardDescription>Desc</CardDescription>
        </CardHeader>
        <CardContent>Corpo</CardContent>
        <CardFooter>Rodape</CardFooter>
      </Card>,
    );
    expect(screen.getByRole("heading", { name: "Titulo" })).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByText("Corpo")).toBeInTheDocument();
    expect(screen.getByText("Rodape")).toBeInTheDocument();
    expect(screen.getByTestId("card")).toHaveClass("border-border");
  });
});
