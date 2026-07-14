import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CampoStatusViva from "../../src/components/CampoStatusViva";

describe("CampoStatusViva", () => {
  it("quando marcada, mostra o texto de ajuda", () => {
    render(<CampoStatusViva value={true} onChange={vi.fn()} />);

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).toBeChecked();
    expect(
      screen.getByText("Deixe esta caixa marcada caso a árvore continue viva."),
    ).toBeInTheDocument();
  });

  it("quando desmarcada, esconde o texto de ajuda", () => {
    render(<CampoStatusViva value={false} onChange={vi.fn()} />);

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).not.toBeChecked();
    expect(
      screen.queryByText("Deixe esta caixa marcada caso a árvore continue viva."),
    ).not.toBeInTheDocument();
  });

  it("chama onChange com o novo valor ao alternar", async () => {
    const onChange = vi.fn();
    render(<CampoStatusViva value={true} onChange={onChange} />);

    await userEvent.click(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    );

    expect(onChange).toHaveBeenCalledWith(false);
  });
});
