import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Timeline from "../../src/components/Timeline";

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
    data: "2026-01-10T12:00:00",
    foto: "https://x/plantio.jpg",
    comentario: "Dia do plantio",
  },
  {
    id: "2",
    data: "2026-02-15T12:00:00",
    foto: "https://x/crescimento.jpg",
    comentario: "Cresceu bastante",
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
});
