import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Separator } from "@/components/separator";

describe("Separator", () => {
  it("renderiza hr com role separator", () => {
    render(<Separator />);
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });
});
