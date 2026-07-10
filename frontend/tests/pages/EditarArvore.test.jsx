import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import EditarArvore from "../../src/pages/EditarArvore";
import api from "../../src/services/api";
import { salvarUsuarioLogado, usuarioLogado } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const arvore = {
  id: 5,
  especie: "Ypê Amarelo",
  nome_crianca: "Ely Jr.",
  escola: "EE Milton Pinheiro",
  comunidade: "",
  cadastrado_por: "usuario-dono",
  url_foto_inicial: "https://exemplo.com/foto.jpg",
};

function renderEditar() {
  return render(
    <MemoryRouter initialEntries={["/arvore/5/editar"]}>
      <AuthProvider>
        <Routes>
          <Route path="/arvore/:id/editar" element={<EditarArvore />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("EditarArvore", () => {
  it("busca a árvore e pré-preenche o formulário para o dono", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "usuario-dono" }));
    api.get.mockResolvedValueOnce({ data: { arvore: [arvore] } });

    renderEditar();

    await waitFor(() =>
      expect(screen.getByLabelText("Espécie")).toHaveValue("Ypê Amarelo"),
    );
    expect(api.get).toHaveBeenCalledWith("/api/arvore/5");
    expect(
      screen.getByRole("heading", { name: "Editar árvore" }),
    ).toBeInTheDocument();
  });

  it("bloqueia o acesso para quem não é dono nem admin", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "outro-usuario", role: "user" }));
    api.get.mockResolvedValueOnce({ data: { arvore: [arvore] } });

    renderEditar();

    await waitFor(() =>
      expect(
        screen.getByText("Você não tem permissão para editar esta árvore."),
      ).toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("heading", { name: "Editar árvore" }),
    ).not.toBeInTheDocument();
  });

  it("permite acesso para admin mesmo sem ser o dono", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "outro-usuario", role: "admin" }));
    api.get.mockResolvedValueOnce({ data: { arvore: [arvore] } });

    renderEditar();

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Editar árvore" }),
      ).toBeInTheDocument(),
    );
  });

  it("mostra mensagem de erro quando a árvore não é encontrada", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "usuario-dono" }));
    api.get.mockResolvedValueOnce({ data: { arvore: [] } });

    renderEditar();

    await waitFor(() =>
      expect(screen.getByText("Árvore não encontrada.")).toBeInTheDocument(),
    );
  });
});
