import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Stack } from "@/components/stack";

describe("Stack", () => {
  it("padrao coluna gap 4 e variantes", () => {
    render(
      <div>
        <Stack>a</Stack>
        <Stack gap={2} direction="row">b</Stack>
      </div>,
    );
    expect(screen.getByText("a")).toHaveClass("flex-col", "gap-4");
    expect(screen.getByText("b")).toHaveClass("flex-row", "gap-2");
  });
});
