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
  url_foto_inicial: "https://exemplo.com/foto-inicial.jpg",
  url_ultima_foto: "https://exemplo.com/foto.jpg",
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

  it("mostra 'Sem foto' quando não há foto mais recente", () => {
    renderComProvedores(
      <TreeCard arvore={{ ...arvoreBase, url_ultima_foto: null }} />,
    );

    expect(screen.getByText("Sem foto")).toBeInTheDocument();
  });

  it("não quebra quando não há comunidade", () => {
    renderComProvedores(
      <TreeCard arvore={{ ...arvoreBase, comunidade: null }} />,
    );

    expect(screen.queryByText("Comunidade da Aly")).not.toBeInTheDocument();
  });

  it("mostra a data de plantio no dia certo, sem cair um dia por fuso horário", () => {
    // Regressão: data_plantio vem sem hora ("YYYY-MM-DD"); new Date() direto
    // nisso é interpretado como meia-noite UTC e caía um dia pra trás em
    // fusos atrás de UTC (Brasil).
    renderComProvedores(<TreeCard arvore={arvoreBase} />);

    expect(screen.getByText("Plantada em 07/07/2026")).toBeInTheDocument();
  });

  it("mostra a foto em preto e branco quando a árvore não sobreviveu", () => {
    renderComProvedores(
      <TreeCard arvore={{ ...arvoreBase, status_viva: false }} />,
    );

    expect(screen.getByAltText("Árvore de Ely Jr.")).toHaveClass("grayscale");
  });

  it("mostra a foto colorida quando a árvore está viva", () => {
    renderComProvedores(<TreeCard arvore={arvoreBase} />);

    expect(screen.getByAltText("Árvore de Ely Jr.")).not.toHaveClass(
      "grayscale",
    );
  });

  it("usa url_ultima_foto como capa, não url_foto_inicial", () => {
    renderComProvedores(<TreeCard arvore={arvoreBase} />);

    expect(screen.getByAltText("Árvore de Ely Jr.")).toHaveAttribute(
      "src",
      "https://exemplo.com/foto.jpg",
    );
  });
});
