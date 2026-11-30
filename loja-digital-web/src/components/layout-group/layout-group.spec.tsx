import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LayoutGroup } from "@/components/layout-group";

describe("LayoutGroup", () => {
  it("padrao coluna gap 4 e variantes", () => {
    render(
      <div>
        <LayoutGroup>a</LayoutGroup>
        <LayoutGroup gap={2} direction="row">b</LayoutGroup>
      </div>,
    );
    expect(screen.getByText("a")).toHaveClass("flex-col", "gap-4");
    expect(screen.getByText("b")).toHaveClass("flex-row", "gap-2");
  });
});
