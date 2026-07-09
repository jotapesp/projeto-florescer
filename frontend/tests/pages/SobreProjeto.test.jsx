import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SobreProjeto from "../../src/pages/SobreProjeto";

describe("SobreProjeto", () => {
  it("mostra o título institucional", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByRole("heading", { name: "Projeto Florescer do Amanhã" }),
    ).toBeInTheDocument();
  });

  it("mostra o texto institucional na aba padrão", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByText(/Semeando cuidado, meio ambiente e cidadania/),
    ).toBeInTheDocument();
  });

  it("mostra a citação final na aba padrão", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByText(/fortalece o futuro das próximas gerações/),
    ).toBeInTheDocument();
  });

  it("mostra os dados do idealizador do projeto e o e-mail de contato", () => {
    render(<SobreProjeto />);

    expect(screen.getByText("Milton Pinheiro Silva")).toBeInTheDocument();
    expect(screen.getByText("Psicólogo CRP 14/08189-0")).toBeInTheDocument();
    expect(screen.getByText("Idealizador")).toBeInTheDocument();
    expect(screen.getByText("miltonpinheiro65@gmail.com")).toBeInTheDocument();
  });

  it("mostra os parceiros institucionais ao clicar na aba Parceiros", async () => {
    render(<SobreProjeto />);

    await userEvent.click(screen.getByRole("button", { name: "Parceiros" }));

    expect(
      screen.getByText("Prefeitura Municipal de Figueirão/MS"),
    ).toBeInTheDocument();
    expect(screen.getByText("Casa da Memória")).toBeInTheDocument();
    expect(
      screen.queryByText(/Semeando cuidado, meio ambiente e cidadania/),
    ).not.toBeInTheDocument();
  });

  it("mostra as metas da fase piloto ao clicar na aba Metas", async () => {
    render(<SobreProjeto />);

    await userEvent.click(screen.getByRole("button", { name: "Metas" }));

    expect(
      screen.getByRole("heading", { name: "Metas da fase piloto (2026)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Produzir até 200 mudas de espécies nativas do Cerrado/),
    ).toBeInTheDocument();
  });

  it("volta a mostrar o texto institucional ao clicar em Sobre o projeto", async () => {
    render(<SobreProjeto />);

    await userEvent.click(screen.getByRole("button", { name: "Metas" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Sobre o projeto" }),
    );

    expect(
      screen.getByText(/Semeando cuidado, meio ambiente e cidadania/),
    ).toBeInTheDocument();
  });
});
