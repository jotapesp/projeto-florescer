import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import TreeCard from "../../src/components/TreeCard";
import { renderComProvedores } from "../test-utils";

const arvoreBase = {
  id: 1,
  especie: "Ypê Amarelo",
  nome_crianca: "Ely Jr.",
  escola: "Escola Estadual Milton Pinheiro",
  comunidade: "Comunidade da Aly",
  url_foto_inicial: "https://exemplo.com/foto.jpg",
  data_plantio: "2026-07-07",
};

describe("TreeCard", () => {
  it("renderiza os dados da árvore e o link para o detalhe", () => {
    renderComProvedores(<TreeCard arvore={arvoreBase} />);

    expect(screen.getByText("Ely Jr.")).toBeInTheDocument();
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
    expect(
      screen.getByText("Escola Estadual Milton Pinheiro"),
    ).toBeInTheDocument();
    expect(screen.getByText("Comunidade da Aly")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/arvore/1");
  });

  it("mostra 'Sem foto' quando não há foto inicial", () => {
    renderComProvedores(
      <TreeCard arvore={{ ...arvoreBase, url_foto_inicial: null }} />,
    );

    expect(screen.getByText("Sem foto")).toBeInTheDocument();
  });

  it("não quebra quando não há comunidade", () => {
    renderComProvedores(
      <TreeCard arvore={{ ...arvoreBase, comunidade: null }} />,
    );

    expect(screen.queryByText("Comunidade da Aly")).not.toBeInTheDocument();
  });
});
