import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelDireito from "../../src/components/PainelDireito";
import { useFecharComEsc } from "../../src/hooks/useFecharComEsc";

describe("PainelDireito", () => {
  it("mostra o título e o conteúdo quando aberto", () => {
    render(
      <PainelDireito aberto titulo="Novo post" onFechar={() => {}}>
        <p>Conteúdo do painel</p>
      </PainelDireito>,
    );

    expect(screen.getByText("Novo post")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo do painel")).toBeInTheDocument();
  });

  it("fecha ao clicar no X", async () => {
    const onFechar = vi.fn();
    render(
      <PainelDireito aberto titulo="Novo post" onFechar={onFechar}>
        <p>Conteúdo</p>
      </PainelDireito>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onFechar).toHaveBeenCalled();
  });

  it("fecha ao clicar no backdrop", async () => {
    const onFechar = vi.fn();
    const { container } = render(
      <PainelDireito aberto titulo="Novo post" onFechar={onFechar}>
        <p>Conteúdo</p>
      </PainelDireito>,
    );

    await userEvent.click(container.querySelector(".bg-black\\/40"));
    expect(onFechar).toHaveBeenCalled();
  });

  it("fecha ao pressionar Escape quando combinado com useFecharComEsc", async () => {
    const onFechar = vi.fn();
    function Wrapper() {
      useFecharComEsc(true, onFechar);
      return (
        <PainelDireito aberto titulo="Novo post" onFechar={onFechar}>
          <p>Conteúdo</p>
        </PainelDireito>
      );
    }

    render(<Wrapper />);
    await userEvent.keyboard("{Escape}");
    expect(onFechar).toHaveBeenCalled();
  });
});
