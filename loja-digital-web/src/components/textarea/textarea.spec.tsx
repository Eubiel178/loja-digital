import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Textarea } from "@/components/textarea";

describe("Textarea", () => {
  it("digita e marca invalido", async () => {
    render(<Textarea invalid aria-label="Msg" />);
    const el = screen.getByLabelText("Msg");
    await userEvent.type(el, "oi");
    expect(el).toHaveValue("oi");
    expect(el).toHaveAttribute("aria-invalid", "true");
  });
});
