import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DetalheVinculosUsuario from "../../src/components/DetalheVinculosUsuario";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function configurarApi({
  arvores = [],
  monitores = [],
  responsaveis = [],
} = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/api/arvores") return Promise.resolve({ data: { arvores } });
    if (url === "/api/monitores") return Promise.resolve({ data: { dados: monitores } });
    if (url === "/api/responsaveis")
      return Promise.resolve({ data: { dados: responsaveis } });
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

describe("DetalheVinculosUsuario", () => {
  it("mostra 'ainda não é monitor/responsável' quando não há vínculo", async () => {
    configurarApi();

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    expect(await screen.findByText("Ainda não é monitor")).toBeInTheDocument();
    expect(
      screen.getByText("Ainda não é responsável legal"),
    ).toBeInTheDocument();
  });

  it("mostra a quantidade de árvores vinculadas quando já é monitor", async () => {
    configurarApi({
      monitores: [{ id: 5, nome: "Ana", cod_identificacao: "COD-5", user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_monitor: 5, id_responsavel_legal: null },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", id_monitor: null, id_responsavel_legal: null },
      ],
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    expect(await screen.findByText("É monitor de 1 árvore(s)")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar vínculo" }),
    ).toBeInTheDocument();
  });

  it("abrir o vínculo de monitor já existente pré-marca as árvores certas (livres + já suas)", async () => {
    configurarApi({
      monitores: [{ id: 5, nome: "Ana", cod_identificacao: "COD-5", user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_monitor: 5, id_responsavel_legal: null },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", id_monitor: null, id_responsavel_legal: null },
        { id: 3, nome_crianca: "Bia", especie: "Ypê Branco", id_monitor: 99, id_responsavel_legal: null },
      ],
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    await userEvent.click(await screen.findByRole("button", { name: "Editar vínculo" }));

    expect(screen.getByRole("checkbox", { name: /Ely - Ypê/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Cesinha/ })).not.toBeChecked();
    // árvore 3 pertence a outro monitor (id 99) e não deveria nem aparecer na lista
    expect(screen.queryByText(/Bia - Ypê Branco/)).not.toBeInTheDocument();
  });

  it("marca como monitor pela primeira vez abre o popup no modo de criação", async () => {
    configurarApi({
      arvores: [
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", id_monitor: null, id_responsavel_legal: null },
      ],
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Marcar como monitor" }),
    );

    expect(screen.getByLabelText("Vincular árvores agora")).toBeChecked();
  });

  it("pré-preenche o nome do popup com o nome do usuário ao marcar pela primeira vez", async () => {
    configurarApi({ arvores: [] });

    render(<DetalheVinculosUsuario usuarioId="user-1" nomeUsuario="Ana Silva" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Marcar como monitor" }),
    );

    expect(screen.getByLabelText("Nome")).toHaveValue("Ana Silva");
  });

  it("após confirmar o vínculo, mostra a mensagem de sucesso e recarrega os dados", async () => {
    configurarApi({
      monitores: [{ id: 5, nome: "Ana", cod_identificacao: null, user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_monitor: 5, id_responsavel_legal: null },
      ],
    });
    api.post.mockResolvedValueOnce({ data: { avisos: ["Aviso de teste"] } });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    await userEvent.click(await screen.findByRole("button", { name: "Editar vínculo" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Vínculo atualizado com sucesso!"),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("Aviso de teste")).toBeInTheDocument();
    // o popup fecha depois do sucesso
    expect(screen.queryByRole("button", { name: "Confirmar" })).not.toBeInTheDocument();
    // recarrega os dados (2 rounds de fetch: mount + depois do sucesso)
    expect(api.get).toHaveBeenCalledWith("/api/arvores");
  });

  it("mostra botão de gerar acesso temporário por árvore do responsável", async () => {
    configurarApi({
      responsaveis: [{ id: 8, nome: "Ana", user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_responsavel_legal: 8 },
      ],
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    expect(
      await screen.findByRole("button", { name: "Gerar acesso temporário" }),
    ).toBeInTheDocument();
  });

  it("gera o token e mostra o resultado", async () => {
    configurarApi({
      responsaveis: [{ id: 8, nome: "Ana", user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_responsavel_legal: 8 },
      ],
    });
    api.post.mockResolvedValueOnce({
      data: {
        token_temporario: "8f14e#a1b2c3d4",
        expira_em: "19-7-2026-14:16",
      },
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Gerar acesso temporário" }),
    );

    expect(await screen.findByText("8f14e#a1b2c3d4")).toBeInTheDocument();
    expect(
      screen.getByText("Token gerado (expira em 19-7-2026-14:16):"),
    ).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/api/admin/token",
      expect.any(FormData),
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    const formData = api.post.mock.calls[0][1];
    expect(formData.get("id_responsavel")).toBe("8");
    expect(formData.get("id_arvore")).toBe("1");
  });

  it("mostra erro se a geração do token falhar", async () => {
    configurarApi({
      responsaveis: [{ id: 8, nome: "Ana", user_id: "user-1" }],
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", id_responsavel_legal: 8 },
      ],
    });
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Falha ao gerar token" } },
    });

    render(<DetalheVinculosUsuario usuarioId="user-1" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Gerar acesso temporário" }),
    );

    expect(await screen.findByText("Falha ao gerar token")).toBeInTheDocument();
  });
});
