import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AcessoTemporarioProvider } from "../../src/context/AcessoTemporarioContext";
import ProtectedRouteTemporario from "../../src/components/ProtectedRouteTemporario";
import ArvoresResponsavel from "../../src/pages/ArvoresResponsavel";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const STORAGE_KEY = "florescer_acesso_temporario";

function salvarResponsavelLogado(responsavel) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responsavel));
}

function configurarApi({ arvores = [], fotosPorArvore = {} } = {}) {
  api.get.mockImplementation((url, config) => {
    if (url === "/api/arvores") return Promise.resolve({ data: { arvores } });
    if (url === "/api/galeria") {
      const arvoreId = config?.params?.arvore_id;
      return Promise.resolve({ data: { fotos: fotosPorArvore[arvoreId] ?? [] } });
    }
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={["/acesso-temporario/arvores"]}>
      <AcessoTemporarioProvider>
        <Routes>
          <Route path="/acesso-temporario" element={<div>Tela de acesso</div>} />
          <Route
            path="/acesso-temporario/arvores"
            element={
              <ProtectedRouteTemporario>
                <ArvoresResponsavel />
              </ProtectedRouteTemporario>
            }
          />
        </Routes>
      </AcessoTemporarioProvider>
    </MemoryRouter>,
  );
}

describe("ArvoresResponsavel", () => {
  it("redireciona pra tela de acesso quando não está autenticado", () => {
    renderPagina();

    expect(screen.getByText("Tela de acesso")).toBeInTheDocument();
  });

  it("busca as árvores do responsável logado e mostra a lista", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
    });

    renderPagina();

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/arvores", {
        params: { id_responsavel_legal: 7 },
      }),
    );
    expect(await screen.findByText("Ely")).toBeInTheDocument();
  });

  it("Sair limpa a sessão e volta pra tela de acesso", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi();

    renderPagina();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(screen.getByText("Tela de acesso")).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("título muda entre 'Suas árvores' e 'Suas fotos' conforme a visão", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
    });

    renderPagina();
    await screen.findByText("Ely");
    expect(
      screen.getByRole("heading", { name: "Suas árvores" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Suas fotos" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Árvores" }));

    expect(
      screen.getByRole("heading", { name: "Suas árvores" }),
    ).toBeInTheDocument();
  });

  it("busca e mescla as fotos de todas as árvores ao clicar em 'Buscar suas fotos'", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi({
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", escola: "EE Y" },
      ],
      fotosPorArvore: {
        1: [{ id: 10, url_foto: "https://x/10.jpg", legenda: "Foto 1" }],
        2: [{ id: 20, url_foto: "https://x/20.jpg", legenda: "Foto 2" }],
      },
    });

    renderPagina();
    await screen.findByText("Ely");

    await userEvent.click(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    );

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/galeria", {
        params: { arvore_id: 1 },
      }),
    );
    expect(api.get).toHaveBeenCalledWith("/api/galeria", {
      params: { arvore_id: 2 },
    });
    expect(await screen.findByAltText("Foto 1")).toBeInTheDocument();
    expect(screen.getByAltText("Foto 2")).toBeInTheDocument();
    // troca de visão: a lista de árvores não aparece mais nesse momento
    expect(screen.queryByText("Ely")).not.toBeInTheDocument();
  });

  it("volta pra visão de árvores ao clicar no botão 'Árvores'", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
      fotosPorArvore: { 1: [{ id: 10, url_foto: "https://x/10.jpg", legenda: "Foto 1" }] },
    });

    renderPagina();
    await screen.findByText("Ely");

    await userEvent.click(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    );
    await screen.findByAltText("Foto 1");

    await userEvent.click(screen.getByRole("button", { name: "Árvores" }));

    expect(screen.getByText("Ely")).toBeInTheDocument();
    expect(screen.queryByAltText("Foto 1")).not.toBeInTheDocument();
  });

  it("mostra mensagem de galeria vazia quando nenhuma árvore tem foto geral", async () => {
    salvarResponsavelLogado({ id: 7 });
    configurarApi({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }],
    });

    renderPagina();
    await screen.findByText("Ely");

    await userEvent.click(
      screen.getByRole("button", { name: "Buscar suas fotos" }),
    );

    expect(
      await screen.findByText("Nenhuma foto encontrada."),
    ).toBeInTheDocument();
  });
});
