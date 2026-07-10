import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelEvento, { CampoInfo } from "../../src/components/PainelEvento";

describe("PainelEvento", () => {
  it("mostra o título e o conteúdo", () => {
    render(
      <PainelEvento titulo="Título do evento" onClose={vi.fn()}>
        <p>Conteúdo do painel</p>
      </PainelEvento>,
    );

    expect(screen.getByText("Título do evento")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo do painel")).toBeInTheDocument();
  });

  it("fecha ao clicar no X", async () => {
    const onClose = vi.fn();
    render(
      <PainelEvento titulo="Título" onClose={onClose}>
        <p>Conteúdo</p>
      </PainelEvento>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("fecha ao clicar no fundo escurecido", async () => {
    const onClose = vi.fn();
    const { container } = render(
      <PainelEvento titulo="Título" onClose={onClose}>
        <p>Conteúdo</p>
      </PainelEvento>,
    );

    await userEvent.click(container.querySelector(".bg-black\\/60"));
    expect(onClose).toHaveBeenCalled();
  });

  it("não fecha ao clicar dentro do cartão", async () => {
    const onClose = vi.fn();
    render(
      <PainelEvento titulo="Título" onClose={onClose}>
        <p>Conteúdo</p>
      </PainelEvento>,
    );

    await userEvent.click(screen.getByText("Conteúdo"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("fecha ao pressionar Escape", async () => {
    const onClose = vi.fn();
    render(
      <PainelEvento titulo="Título" onClose={onClose}>
        <p>Conteúdo</p>
      </PainelEvento>,
    );

    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("CampoInfo", () => {
  it("não renderiza nada quando o valor é vazio/nulo", () => {
    const { container } = render(<CampoInfo label="Campo" valor={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renderiza o rótulo e o valor quando preenchido", () => {
    render(<CampoInfo label="Espécie" valor="Ypê Amarelo" />);
    expect(screen.getByText("Espécie")).toBeInTheDocument();
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
  });
});
