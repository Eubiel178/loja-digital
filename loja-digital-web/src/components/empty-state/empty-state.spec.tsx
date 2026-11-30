import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "@/components/empty-state";

describe("EmptyState", () => {
  it("mostra titulo, descricao e acao", () => {
    render(<EmptyState title="Nada aqui" description="Volte depois" action={<button>Voltar</button>} />);
    expect(screen.getByRole("heading", { name: "Nada aqui" })).toBeInTheDocument();
    expect(screen.getByText("Volte depois")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
  });
});
