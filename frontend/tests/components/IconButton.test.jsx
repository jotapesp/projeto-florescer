import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import IconButton from "../../src/components/IconButton";

describe("IconButton", () => {
  it("usa o label como title e aria-label (tooltip nativo no hover)", () => {
    render(
      <IconButton icon={<span>icone</span>} label="Enviar foto" onClick={vi.fn()} />,
    );

    const botao = screen.getByRole("button", { name: "Enviar foto" });
    expect(botao).toHaveAttribute("title", "Enviar foto");
  });

  it("mostra o '+' por padrão", () => {
    render(<IconButton icon={<span>icone</span>} label="Enviar foto" onClick={vi.fn()} />);
    expect(screen.getByText("+")).toBeInTheDocument();
  });

  it("esconde o '+' quando showPlus é false", () => {
    render(
      <IconButton
        icon={<span>icone</span>}
        label="Voltar à página inicial"
        onClick={vi.fn()}
        showPlus={false}
      />,
    );
    expect(screen.queryByText("+")).not.toBeInTheDocument();
  });

  it("chama onClick ao clicar", async () => {
    const onClick = vi.fn();
    render(<IconButton icon={<span>icone</span>} label="Enviar foto" onClick={onClick} />);

    await userEvent.click(screen.getByRole("button", { name: "Enviar foto" }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
