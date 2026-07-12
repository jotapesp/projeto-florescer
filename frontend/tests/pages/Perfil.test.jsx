import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import ProtectedRoute from "../../src/components/ProtectedRoute";
import Perfil from "../../src/pages/Perfil";
import api from "../../src/services/api";
import { salvarUsuarioLogado, usuarioLogado } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderPerfil() {
  return render(
    <MemoryRouter initialEntries={["/perfil"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Tela de login</div>} />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <Perfil />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function configurarApiAdmin({
  arvores = [],
  todasFotos = [],
  minhasFotos = [],
  consentimentosPendentes = [],
  arvoresSemMonitor = [],
  arvoresSemResponsavel = [],
  monitoresDisponiveis = [],
  responsaveisDisponiveis = [],
  usuarios = [],
} = {}) {
  api.get.mockImplementation((url, config) => {
    if (url === "/api/arvores") {
      if (config?.params?.sem_monitor)
        return Promise.resolve({ data: { arvores: arvoresSemMonitor } });
      if (config?.params?.sem_responsavel)
        return Promise.resolve({ data: { arvores: arvoresSemResponsavel } });
      return Promise.resolve({ data: { arvores } });
    }
    if (url === "/api/monitores")
      return Promise.resolve({ data: { dados: monitoresDisponiveis } });
    if (url === "/api/responsaveis")
      return Promise.resolve({ data: { dados: responsaveisDisponiveis } });
    if (url === "/api/admin/galeria")
      return Promise.resolve({ data: { fotos: todasFotos } });
    if (url === "/api/galeria") return Promise.resolve({ data: { fotos: minhasFotos } });
    if (url === "/api/admin/listar-consentimento")
      return Promise.resolve({ data: { dados: consentimentosPendentes } });
    if (url === "/api/admin/usuarios")
      return Promise.resolve({ data: { dados: usuarios } });
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

function configurarApiUsuario({
  arvores = [],
  minhasFotos = [],
  monitores = [],
  responsaveis = [],
} = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/api/arvores") return Promise.resolve({ data: { arvores } });
    if (url === "/api/galeria") return Promise.resolve({ data: { fotos: minhasFotos } });
    if (url === "/api/monitores") return Promise.resolve({ data: { dados: monitores } });
    if (url === "/api/responsaveis")
      return Promise.resolve({ data: { dados: responsaveis } });
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

describe("Perfil - visão admin", () => {
  it("mostra os 10 botões do menu lateral e a árvore por padrão", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
    });

    renderPerfil();

    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());

    expect(screen.getByRole("button", { name: "Cadastrar usuário" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar foto" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Novo post" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Buscar todas as fotos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Consentimento pendente" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Usuários" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Gerar acesso temporário" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar árvore" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Voltar à página inicial" }),
    ).toBeInTheDocument();
  });

  it("abre o painel de novo post", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Novo post" }));

    expect(
      screen.getByRole("heading", { name: "Novo post" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
  });

  it("os botões de buscar fotos não mostram o '+' (só os de criar/cadastrar mostram)", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    expect(
      within(screen.getByRole("button", { name: "Buscar todas as fotos" })).queryByText("+"),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("button", { name: "Buscar suas fotos" })).queryByText("+"),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("button", { name: "Cadastrar árvore" })).getByText("+"),
    ).toBeInTheDocument();
  });

  it("abre o formulário de cadastrar árvore no container central", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar árvore" }));

    expect(
      screen.getByRole("heading", { name: "Cadastrar árvore" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Espécie")).toBeInTheDocument();
  });

  it("abre o painel de cadastro de usuário e cadastra com sucesso", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();
    api.post.mockResolvedValueOnce({
      data: { mensagem: "Usuário novo@florescer.com cadastrado com sucesso!" },
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    await userEvent.type(screen.getByLabelText("Nome"), "Ely");
    await userEvent.type(screen.getByLabelText("Sobrenome (opcional)"), "Jr");
    await userEvent.type(screen.getByLabelText("E-mail"), "novo@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Usuário novo@florescer.com cadastrado com sucesso!"),
      ).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios", {
      email: "novo@florescer.com",
      password: "senha123",
      role: "user",
      nome: "Ely",
      sobrenome: "Jr",
      monitor: null,
      responsavel: null,
    });
  });

  it("marca vínculo de monitor pelo caminho 'vincular agora' e envia no cadastro", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      arvoresSemMonitor: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }],
    });
    api.post.mockResolvedValueOnce({
      data: { mensagem: "Usuário novo@florescer.com cadastrado com sucesso!" },
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Marcar como monitor" }),
    );

    await screen.findByText("Ely - Ypê");
    await userEvent.click(screen.getByText("Ely - Ypê"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      screen.getByText("1 árvore(s) vinculada(s) agora"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar vínculo de monitor" }),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Nome"), "Ana");
    await userEvent.type(screen.getByLabelText("E-mail"), "novo@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Usuário novo@florescer.com cadastrado com sucesso!"),
      ).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios", {
      email: "novo@florescer.com",
      password: "senha123",
      role: "user",
      nome: "Ana",
      sobrenome: null,
      monitor: { cod_identificacao: null, arvore_ids: [1] },
      responsavel: null,
    });
  });

  it("mostra os avisos devolvidos pela API além da mensagem de sucesso", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();
    api.post.mockResolvedValueOnce({
      data: {
        mensagem: "Usuário novo@florescer.com cadastrado com sucesso!",
        avisos: ["Erro ao vincular monitor: árvore 99 não encontrada"],
      },
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    await userEvent.type(screen.getByLabelText("Nome"), "Ely");
    await userEvent.type(screen.getByLabelText("E-mail"), "novo@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Erro ao vincular monitor: árvore 99 não encontrada"),
      ).toBeInTheDocument(),
    );
  });

  it("cancelar o popup de vínculo não marca nada", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Marcar como responsável legal" }),
    );
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/responsaveis", expect.anything()));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.getByRole("button", { name: "Marcar como responsável legal" }),
    ).toBeInTheDocument();
  });

  it("cadastra usuário sem sobrenome, enviando null", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();
    api.post.mockResolvedValueOnce({
      data: { mensagem: "Usuário novo@florescer.com cadastrado com sucesso!" },
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    await userEvent.type(screen.getByLabelText("Nome"), "Ely");
    await userEvent.type(screen.getByLabelText("E-mail"), "novo@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Usuário novo@florescer.com cadastrado com sucesso!"),
      ).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios", {
      email: "novo@florescer.com",
      password: "senha123",
      role: "user",
      nome: "Ely",
      sobrenome: null,
      monitor: null,
      responsavel: null,
    });
  });

  it("busca todas as fotos da galeria ao clicar no botão", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      todasFotos: [{ id: 1, url_foto: "https://x/1.jpg", legenda: "Evento" }],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Buscar todas as fotos" }),
    );

    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/admin/galeria"));
    expect(screen.getByAltText("Evento")).toBeInTheDocument();
  });

  it("busca as próprias fotos ao clicar no botão", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      minhasFotos: [{ id: 2, url_foto: "https://x/2.jpg", legenda: "Minha foto" }],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Buscar suas fotos" }));

    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/galeria"));
    expect(screen.getByAltText("Minha foto")).toBeInTheDocument();
  });

  it("volta pra árvore inicial ao clicar em Voltar à página inicial", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
      minhasFotos: [{ id: 2, url_foto: "https://x/2.jpg", legenda: "Minha foto" }],
    });

    renderPerfil();
    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Buscar suas fotos" }));
    await waitFor(() => expect(screen.getByAltText("Minha foto")).toBeInTheDocument());

    await userEvent.click(
      screen.getByRole("button", { name: "Voltar à página inicial" }),
    );

    expect(screen.getByText("Ely")).toBeInTheDocument();
    expect(screen.queryByAltText("Minha foto")).not.toBeInTheDocument();
  });

  it("abre o painel de enviar foto", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Enviar foto" }));

    expect(screen.getByText("Escolher foto")).toBeInTheDocument();
  });

  it("abre a lista de usuários e mostra nome/sobrenome/e-mail", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      usuarios: [
        {
          id: "user-77",
          email: "ana@florescer.com",
          user_metadata: { nome: "Ana", sobrenome: "Silva" },
        },
      ],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Usuários" }));

    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/admin/usuarios"));
    expect(screen.getByText("Ana Silva")).toBeInTheDocument();
    expect(screen.getByText("ana@florescer.com")).toBeInTheDocument();
  });

  it("seleciona um usuário e abre o painel de detalhes de vínculos", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      usuarios: [
        {
          id: "user-77",
          email: "ana@florescer.com",
          user_metadata: { nome: "Ana", sobrenome: "Silva" },
        },
      ],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Usuários" }));
    await userEvent.click(await screen.findByText("Ana Silva"));

    expect(
      screen.getByRole("heading", { name: "Ana Silva" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Ainda não é monitor")).toBeInTheDocument();

    // regressão: o popup de "marcar como monitor" precisa vir com o nome do
    // usuário já preenchido, não pedir pra redigitar um nome que já se sabe.
    await userEvent.click(screen.getByRole("button", { name: "Marcar como monitor" }));
    expect(screen.getByLabelText("Nome")).toHaveValue("Ana Silva");
  });

  it("abre a tela de gerar acesso temporário e lista responsáveis sem token", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      responsaveisDisponiveis: [{ id: 8, nome: "Ana", cod_identificacao: null }],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Gerar acesso temporário" }),
    );

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/responsaveis", {
        params: { sem_token: true },
      }),
    );
    expect(await screen.findByText("Ana")).toBeInTheDocument();
  });

  it("busca as pendências de consentimento ao clicar no botão", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      consentimentosPendentes: [
        { id: 5, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
      ],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Consentimento pendente" }),
    );

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/admin/listar-consentimento", {
        params: { todos: false },
      }),
    );
    expect(screen.getByText("Ely")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeInTheDocument();
  });

  it("mostra mensagem de lista vazia quando não há pendências", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Consentimento pendente" }),
    );

    await waitFor(() =>
      expect(
        screen.getByText("Nenhuma pendência de consentimento."),
      ).toBeInTheDocument(),
    );
  });

  it("confirma um consentimento e remove a árvore da lista", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      consentimentosPendentes: [
        { id: 5, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
        { id: 6, nome_crianca: "Cesinha", especie: "Ypê Roxo", escola: "EE Y" },
      ],
    });
    api.post.mockResolvedValueOnce({ data: { mensagem: "Consentimento realizado" } });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Consentimento pendente" }),
    );
    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());

    await userEvent.click(screen.getAllByRole("button", { name: "Confirmar" })[0]);

    expect(api.post).toHaveBeenCalledWith("/api/admin/confirmar-consentimento/5");
    await waitFor(() =>
      expect(screen.queryByText("Ely")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Cesinha")).toBeInTheDocument();
  });

  it("mostra mensagem de erro se a confirmação falhar", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApiAdmin({
      consentimentosPendentes: [
        { id: 5, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
      ],
    });
    api.post.mockRejectedValueOnce(new Error("falhou"));

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(
      screen.getByRole("button", { name: "Consentimento pendente" }),
    );
    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Não foi possível confirmar o consentimento."),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("Ely")).toBeInTheDocument();
  });
});

describe("Perfil - visão usuário comum", () => {
  it("mostra só 4 botões (sem cadastrar usuário nem buscar todas as fotos)", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "user-77", role: "user" }));
    configurarApiUsuario({
      arvores: [
        {
          id: 2,
          nome_crianca: "Cesinha",
          especie: "Ypê Roxo",
          escola: "EE Y",
          cadastrado_por: "user-77",
        },
      ],
    });

    renderPerfil();

    await waitFor(() => expect(screen.getByText("Cesinha")).toBeInTheDocument());

    expect(screen.getByRole("button", { name: "Enviar foto" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar árvore" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Voltar à página inicial" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cadastrar usuário" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Buscar todas as fotos" }),
    ).not.toBeInTheDocument();

    expect(api.get).toHaveBeenCalledWith("/api/arvores");
  });

  it("inclui árvores em que o usuário é monitor ou responsável legal, além das que cadastrou", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "user-77", role: "user" }));
    configurarApiUsuario({
      arvores: [
        {
          id: 2,
          nome_crianca: "Cesinha",
          especie: "Ypê Roxo",
          escola: "EE Y",
          cadastrado_por: "outro-user",
          id_monitor: 5,
          id_responsavel_legal: null,
        },
        {
          id: 3,
          nome_crianca: "Bia",
          especie: "Ypê Branco",
          escola: "EE Z",
          cadastrado_por: "outro-user",
          id_monitor: null,
          id_responsavel_legal: 8,
        },
        {
          id: 4,
          nome_crianca: "Duda",
          especie: "Ypê Amarelo",
          escola: "EE W",
          cadastrado_por: "outro-user",
          id_monitor: 99,
          id_responsavel_legal: null,
        },
      ],
      monitores: [{ id: 5, nome: "Ana", user_id: "user-77" }],
      responsaveis: [{ id: 8, nome: "Ana", user_id: "user-77" }],
    });

    renderPerfil();

    await waitFor(() => expect(screen.getByText("Cesinha")).toBeInTheDocument());
    expect(screen.getByText("Bia")).toBeInTheDocument();
    expect(screen.queryByText("Duda")).not.toBeInTheDocument();
  });

  it("abre o formulário de cadastrar árvore no container central", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "user-77", role: "user" }));
    configurarApiUsuario();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar árvore" }));

    expect(
      screen.getByRole("heading", { name: "Cadastrar árvore" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Espécie")).toBeInTheDocument();
  });

  it("busca as próprias fotos ao clicar no botão", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "user-77", role: "user" }));
    configurarApiUsuario({
      minhasFotos: [{ id: 3, url_foto: "https://x/3.jpg", legenda: "Foto do user" }],
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Buscar suas fotos" }));

    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/galeria"));
    expect(screen.getByAltText("Foto do user")).toBeInTheDocument();
  });
});

describe("Perfil - logout", () => {
  it("sai e redireciona para /login", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "user" }));
    configurarApiUsuario();

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(screen.getByText("Tela de login")).toBeInTheDocument();
  });
});
