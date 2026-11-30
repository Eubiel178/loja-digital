import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/button";

describe("Button", () => {
  it("renderiza e dispara onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Comprar</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Comprar" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("loading desabilita, marca aria-busy e nao clica", async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Salvar</Button>);
    const btn = screen.getByRole("button", { name: /salvar/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("aplica variantes e fullWidth", () => {
    render(<Button variant="danger" size="lg" fullWidth>X</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-danger", "h-12", "w-full");
  });

  it("asChild renderiza o filho", () => {
    render(<Button asChild><a href="/x">Ir</a></Button>);
    expect(screen.getByRole("link", { name: "Ir" })).toHaveAttribute("href", "/x");
  });
});
