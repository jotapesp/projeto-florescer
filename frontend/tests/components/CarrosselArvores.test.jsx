import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import CarrosselArvores from "../../src/components/CarrosselArvores";

const arvores = [
  { id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
  { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", escola: "EE Y" },
];

function renderCarrossel(lista) {
  return render(
    <MemoryRouter>
      <CarrosselArvores arvores={lista} />
    </MemoryRouter>,
  );
}

describe("CarrosselArvores", () => {
  beforeEach(() => {
    Element.prototype.scrollBy = vi.fn();
  });

  it("mostra mensagem quando não há árvores", () => {
    renderCarrossel([]);
    expect(
      screen.getByText("Nenhuma árvore cadastrada ainda."),
    ).toBeInTheDocument();
  });

  it("renderiza um card por árvore recebida", () => {
    renderCarrossel(arvores);
    expect(screen.getByText("Ely")).toBeInTheDocument();
    expect(screen.getByText("Cesinha")).toBeInTheDocument();
  });

  it("as setas prev/next rolam o trilho pra trás e pra frente", async () => {
    renderCarrossel(arvores);

    await userEvent.click(
      screen.getByRole("button", { name: "Rolar carrossel para frente" }),
    );
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({
      left: 176,
      behavior: "smooth",
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Rolar carrossel para trás" }),
    );
    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({
      left: -176,
      behavior: "smooth",
    });
  });

  it("mostra a foto em preto e branco quando a árvore não sobreviveu", () => {
    renderCarrossel([
      {
        id: 1,
        nome_crianca: "Ely",
        especie: "Ypê",
        url_foto_inicial: "https://exemplo.com/foto.jpg",
        status_viva: false,
      },
    ]);

    expect(screen.getByAltText("Árvore de Ely")).toHaveClass("grayscale");
  });

  it("mostra a foto colorida quando a árvore está viva", () => {
    renderCarrossel([
      {
        id: 1,
        nome_crianca: "Ely",
        especie: "Ypê",
        url_foto_inicial: "https://exemplo.com/foto.jpg",
        status_viva: true,
      },
    ]);

    expect(screen.getByAltText("Árvore de Ely")).not.toHaveClass("grayscale");
  });
});
