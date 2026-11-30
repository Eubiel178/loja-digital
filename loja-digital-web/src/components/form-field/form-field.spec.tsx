import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/input";

describe("FormField", () => {
  it("liga label, hint e erro ao controle", () => {
    render(
      <FormField id="email" label="E-mail" hint="Usamos para login" error="Invalido">
        <Input />
      </FormField>,
    );
    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("id", "email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Usamos para login Invalido");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalido");
  });

  it("sem erro nao tem alert", () => {
    render(
      <FormField id="n" label="Nome">
        <Input />
      </FormField>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("Nome")).not.toHaveAttribute("aria-invalid");
  });
});
