import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import Navbar from "../../src/components/Navbar";
import { renderComProvedores, salvarUsuarioLogado, usuarioLogado } from "../test-utils";

describe("Navbar", () => {
  it("mostra o ícone de login, esconde o link de cadastro e mostra Sobre o projeto quando deslogado", () => {
    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Entrar")).toHaveAttribute("href", "/login");
    expect(screen.queryByTitle("Cadastrar árvore")).not.toBeInTheDocument();
    expect(screen.getAllByTitle("Árvores")[0]).toHaveAttribute(
      "href",
      "/arvores",
    );
    expect(screen.getAllByTitle("Sobre o projeto")[0]).toHaveAttribute(
      "href",
      "/sobre-projeto",
    );
  });

  it("mostra avatar, link de cadastro e Sobre o projeto quando autenticado", () => {
    salvarUsuarioLogado(usuarioLogado({ email: "ana@florescer.com" }));

    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Meu perfil")).toHaveAttribute("href", "/perfil");
    expect(screen.getByText("AN")).toBeInTheDocument();
    expect(screen.getAllByTitle("Cadastrar árvore")[0]).toHaveAttribute(
      "href",
      "/cadastrar-arvore",
    );
    expect(screen.getAllByTitle("Árvores")[0]).toHaveAttribute(
      "href",
      "/arvores",
    );
    expect(screen.getAllByTitle("Sobre o projeto")[0]).toHaveAttribute(
      "href",
      "/sobre-projeto",
    );
  });

  it("cada link do menu tem um ícone equivalente pra versão mobile, com tooltip no ícone", () => {
    salvarUsuarioLogado(usuarioLogado({ email: "ana@florescer.com" }));

    renderComProvedores(<Navbar />);

    // getAllByTitle[1] é o <span> que envolve o ícone (o [0] é o <a> pai,
    // que também tem o mesmo title) — confirma que o tooltip aparece
    // exatamente sobre o ícone, não só no link inteiro.
    expect(screen.getAllByTitle("Árvores")[1].querySelector("svg")).toBeInTheDocument();
    expect(
      screen.getAllByTitle("Sobre o projeto")[1].querySelector("svg"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByTitle("Cadastrar árvore")[1].querySelector("svg"),
    ).toBeInTheDocument();
  });
});
