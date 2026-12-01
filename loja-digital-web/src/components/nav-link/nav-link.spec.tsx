import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { NavLink } from "@/components/nav-link";

it("renders a link to the given href", () => {
  render(<NavLink href="/produtos">Produtos</NavLink>);
  expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute("href", "/produtos");
});

it("forwards onClick", async () => {
  const onClick = vi.fn();
  render(
    <NavLink href="/produtos" onClick={onClick}>
      Produtos
    </NavLink>,
  );
  await userEvent.click(screen.getByRole("link", { name: "Produtos" }));
  expect(onClick).toHaveBeenCalledOnce();
});
