import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ListaArvores from "../../src/components/ListaArvores";

function renderLista(arvores) {
  return render(
    <MemoryRouter>
      <ListaArvores arvores={arvores} />
    </MemoryRouter>,
  );
}

describe("ListaArvores", () => {
  it("mostra mensagem quando não há árvores", () => {
    renderLista([]);

    expect(screen.getByText("Nenhuma árvore encontrada.")).toBeInTheDocument();
  });

  it("lista as árvores com link pra página de cada uma", () => {
    renderLista([
      { id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
      { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", escola: "EE Y" },
    ]);

    expect(screen.getByText("Ely")).toBeInTheDocument();
    expect(screen.getByText("Ypê · EE X")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ely.*Ver →/s })).toHaveAttribute(
      "href",
      "/arvore/1",
    );
    expect(screen.getByRole("link", { name: /Cesinha.*Ver →/s })).toHaveAttribute(
      "href",
      "/arvore/2",
    );
  });
});
