import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Input } from "@/components/input";

describe("Input", () => {
  it("aceita digitacao e ref", async () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="Nome" />);
    await userEvent.type(screen.getByLabelText("Nome"), "ana");
    expect(ref.current?.value).toBe("ana");
  });

  it("invalid => aria-invalid", () => {
    render(<Input invalid aria-label="Email" />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });
});
