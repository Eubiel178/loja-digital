import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Text } from "@/components/text";

describe("Text", () => {
  it("variante e tag", () => {
    render(<Text variant="small" as="span">Ola</Text>);
    const el = screen.getByText("Ola");
    expect(el.tagName).toBe("SPAN");
    expect(el).toHaveClass("text-sm");
  });
});
