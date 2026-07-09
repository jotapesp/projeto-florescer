import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import Navbar from "../../src/components/Navbar";
import { renderComProvedores, salvarUsuarioLogado, usuarioLogado } from "../test-utils";

describe("Navbar", () => {
  it("mostra o ícone de login, esconde o link de cadastro e mostra Sobre o projeto quando deslogado", () => {
    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Entrar")).toHaveAttribute("href", "/login");
    expect(screen.queryByText("Cadastrar árvore")).not.toBeInTheDocument();
    expect(screen.getByText("Árvores")).toHaveAttribute("href", "/arvores");
    expect(screen.getByText("Sobre o projeto")).toHaveAttribute(
      "href",
      "/sobre-projeto",
    );
  });

  it("mostra avatar, link de cadastro e Sobre o projeto quando autenticado", () => {
    salvarUsuarioLogado(usuarioLogado({ email: "ana@florescer.com" }));

    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Meu perfil")).toHaveAttribute("href", "/perfil");
    expect(screen.getByText("AN")).toBeInTheDocument();
    expect(screen.getByText("Cadastrar árvore")).toHaveAttribute(
      "href",
      "/cadastrar-arvore",
    );
    expect(screen.getByText("Árvores")).toHaveAttribute("href", "/arvores");
    expect(screen.getByText("Sobre o projeto")).toHaveAttribute(
      "href",
      "/sobre-projeto",
    );
  });
});
