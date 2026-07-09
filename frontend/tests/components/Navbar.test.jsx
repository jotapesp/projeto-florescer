import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import Navbar from "../../src/components/Navbar";
import { renderComProvedores, salvarUsuarioLogado, usuarioLogado } from "../test-utils";

describe("Navbar", () => {
  it("mostra o ícone de login e esconde o link de cadastro quando deslogado", () => {
    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Entrar")).toHaveAttribute("href", "/login");
    expect(screen.queryByText("Cadastrar árvore")).not.toBeInTheDocument();
  });

  it("mostra avatar e link de cadastro quando autenticado", () => {
    salvarUsuarioLogado(usuarioLogado({ email: "ana@florescer.com" }));

    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Meu perfil")).toHaveAttribute("href", "/perfil");
    expect(screen.getByText("AN")).toBeInTheDocument();
    expect(screen.getByText("Cadastrar árvore")).toHaveAttribute(
      "href",
      "/cadastrar-arvore",
    );
  });
});
