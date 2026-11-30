import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Select } from "@/components/select";

describe("Select", () => {
  it("seleciona opcao", async () => {
    render(
      <Select aria-label="Plataforma" invalid>
        <option value="pc">PC</option>
        <option value="ps">PS</option>
      </Select>,
    );
    const el = screen.getByRole("combobox", { name: "Plataforma" });
    await userEvent.selectOptions(el, "ps");
    expect(el).toHaveValue("ps");
    expect(el).toHaveAttribute("aria-invalid", "true");
  });
});
