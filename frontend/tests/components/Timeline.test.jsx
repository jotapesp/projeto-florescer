import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Timeline from "../../src/components/Timeline";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

function formatarDataEsperada(data) {
  return new Date(data).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const marcos = [
  {
    id: "1",
    tipo: "inicial",
    data: "2026-01-10T12:00:00",
    foto: "https://x/plantio.jpg",
    comentario: "Dia do plantio",
    especie: "Ypê Amarelo",
    nome_crianca: "Ely",
  },
  {
    id: "2",
    tipo: "historico",
    data: "2026-02-15T12:00:00",
    foto: "https://x/crescimento.jpg",
    comentario: "Cresceu bastante",
    etapa: "estufa",
  },
];

describe("Timeline", () => {
  it("mostra mensagem quando não há marcos", () => {
    render(<Timeline marcos={[]} />);

    expect(
      screen.getByText("Ainda não há fotos de acompanhamento para esta árvore."),
    ).toBeInTheDocument();
  });

  it("renderiza cada marco com data formatada e comentário", () => {
    render(<Timeline marcos={marcos} />);

    // renderiza duas vezes (versão mobile + versão desktop, alternadas via CSS)
    expect(
      screen.getAllByText(formatarDataEsperada(marcos[0].data)),
    ).toHaveLength(2);
    expect(
      screen.getAllByText(formatarDataEsperada(marcos[1].data)),
    ).toHaveLength(2);
    expect(screen.getAllByText("Dia do plantio")).toHaveLength(2);
    expect(screen.getAllByText("Cresceu bastante")).toHaveLength(2);
  });

  it("abre o lightbox ao clicar em uma foto e fecha ao clicar no X", async () => {
    render(<Timeline marcos={marcos} />);

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();

    const fotos = screen.getAllByAltText("Dia do plantio");
    await userEvent.click(fotos[0]);

    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
  });

  it("abre o painel de evento inicial ao clicar na bolinha do marco inicial", async () => {
    render(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Dia do plantio",
    });
    await userEvent.click(bolinhas[0]);

    expect(
      screen.getByRole("heading", { name: "Árvore cadastrada" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
  });

  it("abre o painel de histórico ao clicar na bolinha de um marco de acompanhamento", async () => {
    render(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Cresceu bastante",
    });
    await userEvent.click(bolinhas[0]);

    expect(
      screen.getByRole("heading", { name: "Na estufa" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comentário")).toBeInTheDocument();
  });

  it("fecha o painel de evento ao clicar no X", async () => {
    render(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Dia do plantio",
    });
    await userEvent.click(bolinhas[0]);
    expect(
      screen.getByRole("heading", { name: "Árvore cadastrada" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      screen.queryByRole("heading", { name: "Árvore cadastrada" }),
    ).not.toBeInTheDocument();
  });
});
