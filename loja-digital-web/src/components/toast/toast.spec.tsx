import { describe, expect, it, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "@/components/toast";

function Trigger() {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: "Salvo", description: "Tudo certo", tone: "success" })}>go</button>;
}

describe("Toast", () => {
  afterEach(() => vi.useRealTimers());

  it("aparece na regiao aria-live e some sozinho", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText("go"));
    const region = screen.getByRole("region", { name: "Notificacoes" });
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("SalvoTudo certo");
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(region).toBeEmptyDOMElement();
  });

  it("useToast fora do provider lanca erro", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
  });
});
