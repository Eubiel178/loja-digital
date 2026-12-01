import { describe, expect, it, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider, useToast } from "@/components/toast";

function Trigger() {
  const { toast } = useToast();
  return (
    <>
      <button onClick={() => toast({ title: "Salvo", description: "Tudo certo", tone: "success" })}>go</button>
      <button onClick={() => toast({ title: "Falhou", description: "Tente de novo", tone: "danger" })}>go-danger</button>
    </>
  );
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
      vi.advanceTimersByTime(5000 + 120);
    });
    expect(region).toBeEmptyDOMElement();
  });

  it("toast de erro nao some sozinho e tem botao de fechar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByText("go-danger"));
    expect(screen.getByText("Falhou")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByText("Falhou")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Fechar notificação" }));
    act(() => {
      vi.advanceTimersByTime(120);
    });
    expect(screen.queryByText("Falhou")).toBeNull();
  });

  it("useToast fora do provider lanca erro", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/);
  });
});
