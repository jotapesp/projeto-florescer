import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Navbar from "../../src/components/Navbar";
import { AuthProvider } from "../../src/context/AuthContext";
import { AcessoTemporarioProvider } from "../../src/context/AcessoTemporarioContext";
import { renderComProvedores, salvarUsuarioLogado, usuarioLogado } from "../test-utils";

const ACESSO_TEMPORARIO_STORAGE_KEY = "florescer_acesso_temporario";

function salvarAcessoTemporarioLogado(responsavel) {
  localStorage.setItem(ACESSO_TEMPORARIO_STORAGE_KEY, JSON.stringify(responsavel));
}

function renderComRotas() {
  return render(
    <MemoryRouter initialEntries={["/arvores"]}>
      <AuthProvider>
        <AcessoTemporarioProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<div>Página inicial</div>} />
            <Route path="/arvores" element={<div>Página de árvores</div>} />
          </Routes>
        </AcessoTemporarioProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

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

  it("linka pra 'Suas árvores' quando logado por acesso temporário, e Sair desloga", async () => {
    salvarAcessoTemporarioLogado({ id: 7 });

    renderComRotas();

    expect(screen.getByTitle("Suas árvores")).toHaveAttribute(
      "href",
      "/acesso-temporario/arvores",
    );

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(screen.getByText("Página inicial")).toBeInTheDocument();
    expect(localStorage.getItem(ACESSO_TEMPORARIO_STORAGE_KEY)).toBeNull();
  });

  it("login normal tem prioridade sobre acesso temporário se os dois estiverem salvos", () => {
    salvarUsuarioLogado(usuarioLogado({ email: "ana@florescer.com" }));
    salvarAcessoTemporarioLogado({ id: 7 });

    renderComProvedores(<Navbar />);

    expect(screen.getByTitle("Meu perfil")).toHaveAttribute("href", "/perfil");
    expect(screen.queryByTitle("Suas árvores")).not.toBeInTheDocument();
  });
});
