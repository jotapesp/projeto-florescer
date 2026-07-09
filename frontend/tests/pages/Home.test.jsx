import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Home from "../../src/pages/Home";
import api from "../../src/services/api";
import { renderComProvedores, salvarUsuarioLogado, usuarioLogado } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const seteArvores = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  nome_crianca: `Criança ${i + 1}`,
  especie: "Ypê",
  escola: "EE X",
}));

const doisPosts = [
  { id: 10, texto: "Primeiro post", created_at: "2026-07-01T12:00:00" },
  { id: 11, texto: "Segundo post", created_at: "2026-07-02T12:00:00" },
];

function configurarApi({
  arvores = [],
  posts = [],
  totalPaginas = 1,
} = {}) {
  api.get.mockImplementation((url, config) => {
    if (url === "/api/arvores") return Promise.resolve({ data: { arvores } });
    if (url === "/api/posts") {
      return Promise.resolve({
        data: { posts, total_paginas: totalPaginas, pagina: config?.params?.pagina ?? 1 },
      });
    }
    if (url.startsWith("/api/posts/") && url.endsWith("/imagens")) {
      return Promise.resolve({ data: { imagens: [] } });
    }
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

describe("Home", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mostra no máximo 5 árvores no carrossel e um link 'Ver mais' pra /arvores", async () => {
    configurarApi({ arvores: seteArvores });

    renderComProvedores(<Home />);

    await waitFor(() => expect(screen.getByText("Criança 1")).toBeInTheDocument());
    expect(screen.getByText("Criança 5")).toBeInTheDocument();
    expect(screen.queryByText("Criança 6")).not.toBeInTheDocument();
    expect(screen.getByText("Ver mais →")).toHaveAttribute("href", "/arvores");
  });

  it("mostra os posts do feed", async () => {
    configurarApi({ posts: doisPosts });

    renderComProvedores(<Home />);

    await waitFor(() =>
      expect(screen.getByText("Primeiro post")).toBeInTheDocument(),
    );
    expect(screen.getByText("Segundo post")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/posts", { params: { pagina: 1 } });
  });

  it("mostra mensagem quando não há posts", async () => {
    configurarApi({ posts: [] });

    renderComProvedores(<Home />);

    await waitFor(() =>
      expect(
        screen.getByText("Nenhum post publicado ainda."),
      ).toBeInTheDocument(),
    );
  });

  it("navega pra próxima página do feed", async () => {
    configurarApi({ posts: doisPosts, totalPaginas: 2 });

    renderComProvedores(<Home />);
    await waitFor(() => expect(screen.getByText("Primeiro post")).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/posts", { params: { pagina: 2 } }),
    );
  });

  it("botão 'Novo post' só aparece pra admin", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "user" }));
    configurarApi();

    renderComProvedores(<Home />);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    expect(
      screen.queryByRole("button", { name: "Novo post" }),
    ).not.toBeInTheDocument();
  });

  it("admin vê o botão 'Novo post' e consegue abrir o painel de criação", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApi();

    renderComProvedores(<Home />);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));

    await userEvent.click(screen.getByRole("button", { name: "Novo post" }));

    expect(screen.getByRole("heading", { name: "Novo post" })).toBeInTheDocument();
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
  });

  it("apaga um post após confirmação", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApi({ posts: doisPosts });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.post.mockResolvedValueOnce({ data: { status: "Post 10 apagado" } });

    renderComProvedores(<Home />);
    await waitFor(() => expect(screen.getByText("Primeiro post")).toBeInTheDocument());

    const botoesApagar = screen.getAllByRole("button", { name: "Apagar post" });
    await userEvent.click(botoesApagar[0]);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/posts/10/apagar"),
    );
  });

  it("não apaga o post se o usuário cancelar a confirmação", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarApi({ posts: doisPosts });
    vi.spyOn(window, "confirm").mockReturnValue(false);

    renderComProvedores(<Home />);
    await waitFor(() => expect(screen.getByText("Primeiro post")).toBeInTheDocument());

    const botoesApagar = screen.getAllByRole("button", { name: "Apagar post" });
    await userEvent.click(botoesApagar[0]);

    expect(api.post).not.toHaveBeenCalled();
  });
});
